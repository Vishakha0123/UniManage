


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE OR REPLACE FUNCTION "public"."apply_for_leave"("p_leave_date" "date", "p_duration" "text", "p_reason" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_role text;
    v_rollno text;
    v_empid text;
    v_id bigint;
BEGIN
    v_role := public.get_my_role();

    IF v_role IS NULL
       OR v_role NOT IN ('student', 'teacher') THEN
        RAISE EXCEPTION 'Approved portal access required'
            USING ERRCODE = '42501';
    END IF;

    IF p_leave_date IS NULL
       OR p_leave_date <
          (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::date THEN
        RAISE EXCEPTION 'Leave date cannot be in the past'
            USING ERRCODE = '22023';
    END IF;

    IF p_duration IS NULL
       OR p_duration NOT IN ('Full Day', 'Half Day') THEN
        RAISE EXCEPTION 'Invalid leave duration'
            USING ERRCODE = '22023';
    END IF;

    IF p_reason IS NULL
       OR length(trim(p_reason)) < 5
       OR length(trim(p_reason)) > 500 THEN
        RAISE EXCEPTION 'Reason must contain 5 to 500 characters'
            USING ERRCODE = '22023';
    END IF;

    PERFORM pg_advisory_xact_lock(
        hashtextextended(
            auth.uid()::text || ':' || p_leave_date::text,
            0
        )
    );

    IF v_role = 'student' THEN

        v_rollno := public.get_my_rollno();

        IF v_rollno IS NULL THEN
            RAISE EXCEPTION 'Student profile not linked'
                USING ERRCODE = '42501';
        END IF;

        IF EXISTS (
            SELECT 1
            FROM public.studentleave
            WHERE rollno = v_rollno
            AND leave_date = p_leave_date
            AND status IN ('pending', 'approved')
        ) THEN
            RAISE EXCEPTION 'Leave already exists for this date'
                USING ERRCODE = '23505';
        END IF;

        INSERT INTO public.studentleave (
            rollno,
            leave_date,
            duration,
            reason,
            status
        )
        VALUES (
            v_rollno,
            p_leave_date,
            p_duration,
            trim(p_reason),
            'pending'
        )
        RETURNING id INTO v_id;

    ELSE

        v_empid := public.get_my_empid();

        IF v_empid IS NULL THEN
            RAISE EXCEPTION 'Faculty profile not linked'
                USING ERRCODE = '42501';
        END IF;

        IF EXISTS (
            SELECT 1
            FROM public.teacherleave
            WHERE empid = v_empid
            AND leave_date = p_leave_date
            AND status IN ('pending', 'approved')
        ) THEN
            RAISE EXCEPTION 'Leave already exists for this date'
                USING ERRCODE = '23505';
        END IF;

        INSERT INTO public.teacherleave (
            empid,
            leave_date,
            duration,
            reason,
            status
        )
        VALUES (
            v_empid,
            p_leave_date,
            p_duration,
            trim(p_reason),
            'pending'
        )
        RETURNING id INTO v_id;

    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'id', v_id,
        'status', 'pending',
        'message', 'Leave application submitted successfully'
    );
END;
$$;


ALTER FUNCTION "public"."apply_for_leave"("p_leave_date" "date", "p_duration" "text", "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."approve_registration"("p_request_id" bigint) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_request public.registration_requests%ROWTYPE;
    v_email text;
    v_registered_email text;
BEGIN

    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required'
        USING ERRCODE = '42501';
    END IF;

    SELECT *
    INTO v_request
    FROM public.registration_requests
    WHERE id = p_request_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Registration request not found';
    END IF;

    IF v_request.status <> 'pending' THEN
        RAISE EXCEPTION 'Request has already been reviewed';
    END IF;

    -- Recheck verified email before approval

    SELECT lower(trim(email))
    INTO v_email
    FROM auth.users
    WHERE id = v_request.user_id
    AND email_confirmed_at IS NOT NULL;

    IF v_request.requested_role = 'student' THEN

        SELECT lower(trim(email))
        INTO v_registered_email
        FROM public.student
        WHERE rollno = v_request.rollno
        FOR UPDATE;

    ELSE

        SELECT lower(trim(email))
        INTO v_registered_email
        FROM public.teacher
        WHERE empid = v_request.empid
        FOR UPDATE;

    END IF;

    IF v_email IS NULL
       OR v_registered_email IS NULL
       OR v_email <> v_registered_email
       OR v_email <> v_request.email THEN

        RAISE EXCEPTION
            'Verified email no longer matches the university record';

    END IF;

    -- Approve and link the account

    UPDATE public.profiles
    SET
        account_status = 'approved',
        student_rollno = v_request.rollno,
        faculty_empid = v_request.empid
    WHERE id = v_request.user_id
    AND role = v_request.requested_role
    AND account_status = 'pending';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pending account profile not found';
    END IF;

    UPDATE public.registration_requests
    SET
        status = 'approved',
        reviewed_at = now(),
        reviewed_by = auth.uid(),
        rejection_reason = NULL
    WHERE id = p_request_id;

    RETURN jsonb_build_object(
        'success', true,
        'status', 'approved',
        'message', 'Registration approved successfully'
    );

END;
$$;


ALTER FUNCTION "public"."approve_registration"("p_request_id" bigint) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_dashboard_stats"() RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO ''
    AS $$
BEGIN

    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required'
        USING ERRCODE = '42501';
    END IF;

    RETURN jsonb_build_object(

        'totalStudents',
        (SELECT COUNT(*) FROM public.student),

        'totalFaculty',
        (SELECT COUNT(*) FROM public.teacher),

        'studentLeaves',
        (SELECT COUNT(*) FROM public.studentleave),

        'facultyLeaves',
        (SELECT COUNT(*) FROM public.teacherleave),

        'totalLeaves',
        (
            (SELECT COUNT(*) FROM public.studentleave)
            +
            (SELECT COUNT(*) FROM public.teacherleave)
        ),

        'totalFeesCollected',
        (
            SELECT COALESCE(SUM(total), 0)
            FROM public.collegefee
        ),

        'totalFeePayments',
        (SELECT COUNT(*) FROM public.collegefee),

        'totalExamRecords',
        (SELECT COUNT(*) FROM public.marks)

    );

END;
$$;


ALTER FUNCTION "public"."get_dashboard_stats"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_faculty_profile"() RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_empid text;
    v_result jsonb;
BEGIN
    v_empid := public.get_my_empid();

    IF v_empid IS NULL THEN
        RAISE EXCEPTION 'Approved faculty access required'
            USING ERRCODE = '42501';
    END IF;

    SELECT jsonb_build_object(
        'empid', t.empid,
        'name', t.name,
        'fname', t.fname,
        'dob', t.dob,
        'address', t.address,
        'phone', t.phone,
        'email', t.email,
        'class_x', t.class_x,
        'class_xii', t.class_xii,
        'education', t.education,
        'department', t.department
    )
    INTO v_result
    FROM public.teacher t
    WHERE t.empid = v_empid;

    RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."get_faculty_profile"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_empid"() RETURNS "text"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT faculty_empid
    FROM public.profiles
    WHERE id = auth.uid()
    AND role = 'teacher'
    AND account_status = 'approved';
$$;


ALTER FUNCTION "public"."get_my_empid"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_exam_results"() RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_rollno text;
    v_result jsonb;
BEGIN
    v_rollno := public.get_my_rollno();

    IF v_rollno IS NULL THEN
        RAISE EXCEPTION 'Approved student access required'
            USING ERRCODE = '42501';
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'semester', m.semester,
                'subjects', jsonb_build_array(
                    s.subject1,
                    s.subject2,
                    s.subject3,
                    s.subject4,
                    s.subject5
                ),
                'marks', jsonb_build_array(
                    m.marks1,
                    m.marks2,
                    m.marks3,
                    m.marks4,
                    m.marks5
                ),
                'totalMarks',
                    m.marks1 + m.marks2 + m.marks3
                    + m.marks4 + m.marks5,
                'percentage',
                    ROUND(
                        (m.marks1 + m.marks2 + m.marks3
                        + m.marks4 + m.marks5)::numeric / 5,
                        2
                    )
            )
            ORDER BY m.semester
        ),
        '[]'::jsonb
    )
    INTO v_result
    FROM public.marks m
    JOIN public.subject s
        ON s.rollno = m.rollno
        AND s.semester = m.semester
    WHERE m.rollno = v_rollno;

    RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."get_my_exam_results"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_fee_details"() RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_rollno text;
    v_course text;
    v_structure jsonb;
    v_payments jsonb;
    v_total numeric;
BEGIN
    v_rollno := public.get_my_rollno();

    IF v_rollno IS NULL THEN
        RAISE EXCEPTION 'Approved student access required'
            USING ERRCODE = '42501';
    END IF;

    SELECT course
    INTO v_course
    FROM public.student
    WHERE rollno = v_rollno;

    SELECT to_jsonb(f)
    INTO v_structure
    FROM public.fee f
    WHERE f.course = v_course;

    SELECT
        COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'id', c.id,
                    'semester', c.semester,
                    'course', c.course,
                    'branch', c.branch,
                    'total', c.total,
                    'paid_at', c.paid_at
                )
                ORDER BY c.paid_at DESC NULLS LAST, c.id DESC
            ),
            '[]'::jsonb
        ),
        COALESCE(SUM(c.total), 0)
    INTO v_payments, v_total
    FROM public.collegefee c
    WHERE c.rollno = v_rollno;

    RETURN jsonb_build_object(
        'course', v_course,
        'feeStructure', v_structure,
        'payments', v_payments,
        'totalPaid', v_total
    );
END;
$$;


ALTER FUNCTION "public"."get_my_fee_details"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_leaves"() RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_role text;
    v_result jsonb;
BEGIN
    v_role := public.get_my_role();

    IF v_role = 'student' THEN

        SELECT COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'id', l.id,
                    'leave_date', l.leave_date,
                    'duration', l.duration,
                    'reason', l.reason,
                    'status', l.status,
                    'created_at', l.created_at,
                    'reviewed_at', l.reviewed_at
                )
                ORDER BY l.created_at DESC NULLS LAST, l.id DESC
            ),
            '[]'::jsonb
        )
        INTO v_result
        FROM public.studentleave l
        WHERE l.rollno = public.get_my_rollno();

    ELSIF v_role = 'teacher' THEN

        SELECT COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'id', l.id,
                    'leave_date', l.leave_date,
                    'duration', l.duration,
                    'reason', l.reason,
                    'status', l.status,
                    'created_at', l.created_at,
                    'reviewed_at', l.reviewed_at
                )
                ORDER BY l.created_at DESC NULLS LAST, l.id DESC
            ),
            '[]'::jsonb
        )
        INTO v_result
        FROM public.teacherleave l
        WHERE l.empid = public.get_my_empid();

    ELSE
        RAISE EXCEPTION 'Approved portal access required'
            USING ERRCODE = '42501';
    END IF;

    RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."get_my_leaves"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_profile"() RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT jsonb_build_object(
        'id', id,
        'full_name', full_name,
        'role', role,
        'account_status', account_status,
        'student_rollno', student_rollno,
        'faculty_empid', faculty_empid
    )
    FROM public.profiles
    WHERE id = auth.uid();
$$;


ALTER FUNCTION "public"."get_my_profile"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_role"() RETURNS "text"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT role
    FROM public.profiles
    WHERE id = auth.uid()
    AND account_status = 'approved';
$$;


ALTER FUNCTION "public"."get_my_role"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_my_rollno"() RETURNS "text"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT student_rollno
    FROM public.profiles
    WHERE id = auth.uid()
    AND role = 'student'
    AND account_status = 'approved';
$$;


ALTER FUNCTION "public"."get_my_rollno"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."registration_requests" (
    "id" bigint NOT NULL,
    "user_id" "uuid" NOT NULL,
    "full_name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "requested_role" "text" NOT NULL,
    "rollno" "text",
    "empid" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "rejection_reason" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "reviewed_at" timestamp with time zone,
    "reviewed_by" "uuid",
    CONSTRAINT "registration_requests_requested_role_check" CHECK (("requested_role" = ANY (ARRAY['student'::"text", 'teacher'::"text"]))),
    CONSTRAINT "registration_requests_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text"]))),
    CONSTRAINT "registration_role_check" CHECK (((("requested_role" = 'student'::"text") AND ("rollno" IS NOT NULL) AND ("empid" IS NULL)) OR (("requested_role" = 'teacher'::"text") AND ("empid" IS NOT NULL) AND ("rollno" IS NULL))))
);


ALTER TABLE "public"."registration_requests" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_registration_requests"() RETURNS SETOF "public"."registration_requests"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN

    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required'
        USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT *
    FROM public.registration_requests
    ORDER BY
        CASE
            WHEN status = 'pending' THEN 0
            ELSE 1
        END,
        created_at DESC;

END;
$$;


ALTER FUNCTION "public"."get_registration_requests"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_student_profile"() RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_rollno text;
    v_result jsonb;
BEGIN
    v_rollno := public.get_my_rollno();

    IF v_rollno IS NULL THEN
        RAISE EXCEPTION 'Approved student access required'
            USING ERRCODE = '42501';
    END IF;

    SELECT jsonb_build_object(
        'rollno', s.rollno,
        'name', s.name,
        'fname', s.fname,
        'dob', s.dob,
        'address', s.address,
        'phone', s.phone,
        'email', s.email,
        'class_x', s.class_x,
        'class_xii', s.class_xii,
        'course', s.course,
        'branch', s.branch
    )
    INTO v_result
    FROM public.student s
    WHERE s.rollno = v_rollno;

    RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."get_student_profile"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_admin"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
        AND account_status = 'approved'
    );
$$;


ALTER FUNCTION "public"."is_admin"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_staff"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
        AND role IN ('admin', 'teacher')
        AND account_status = 'approved'
    );
$$;


ALTER FUNCTION "public"."is_staff"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."record_fee_payment"("p_rollno" "text", "p_semester" integer) RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
    AS $$
DECLARE
    v_course text;
    v_branch text;
    v_total numeric;
BEGIN
    IF public.is_admin() IS NOT TRUE THEN
        RAISE EXCEPTION 'Administrator access required'
            USING ERRCODE = '42501';
    END IF;


    IF p_semester IS NULL
       OR p_semester NOT BETWEEN 1 AND 8 THEN
        RAISE EXCEPTION 'Invalid semester';
    END IF;

    SELECT course, branch
    INTO v_course, v_branch
    FROM public.student
    WHERE rollno = p_rollno;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Student not found';
    END IF;

    SELECT CASE p_semester
        WHEN 1 THEN semester1
        WHEN 2 THEN semester2
        WHEN 3 THEN semester3
        WHEN 4 THEN semester4
        WHEN 5 THEN semester5
        WHEN 6 THEN semester6
        WHEN 7 THEN semester7
        WHEN 8 THEN semester8
    END
    INTO v_total
    FROM public.fee
    WHERE course = v_course;

    IF v_total IS NULL OR v_total <= 0 THEN
        RAISE EXCEPTION 'Valid fee structure not found';
    END IF;

    PERFORM pg_advisory_xact_lock(
        hashtext('fee:' || p_rollno), p_semester
    );

    IF EXISTS (
        SELECT 1
        FROM public.collegefee
        WHERE rollno = p_rollno
        AND semester = p_semester::text
    ) THEN
        RAISE EXCEPTION 'Fee already recorded for this semester';
    END IF;

    INSERT INTO public.collegefee (
        rollno,
        course,
        branch,
        semester,
        total
    )
    VALUES (
        p_rollno,
        v_course,
        v_branch,
        p_semester::text,
        v_total
    );

END;
$$;


ALTER FUNCTION "public"."record_fee_payment"("p_rollno" "text", "p_semester" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reject_registration"("p_request_id" bigint, "p_reason" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_request public.registration_requests%ROWTYPE;
BEGIN

    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required'
        USING ERRCODE = '42501';
    END IF;

    IF p_reason IS NULL
       OR length(trim(p_reason)) NOT BETWEEN 1 AND 500 THEN
        RAISE EXCEPTION 'Valid rejection reason is required';
    END IF;

    SELECT *
    INTO v_request
    FROM public.registration_requests
    WHERE id = p_request_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Registration request not found';
    END IF;

    IF v_request.status <> 'pending' THEN
        RAISE EXCEPTION 'Request has already been reviewed';
    END IF;

    UPDATE public.profiles
    SET account_status = 'rejected'
    WHERE id = v_request.user_id
    AND role = v_request.requested_role
    AND account_status = 'pending';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pending account profile not found';
    END IF;

    UPDATE public.registration_requests
    SET
        status = 'rejected',
        rejection_reason = trim(p_reason),
        reviewed_at = now(),
        reviewed_by = auth.uid()
    WHERE id = p_request_id;

    RETURN jsonb_build_object(
        'success', true,
        'status', 'rejected',
        'message', 'Registration rejected'
    );

END;
$$;


ALTER FUNCTION "public"."reject_registration"("p_request_id" bigint, "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."review_leave"("p_type" "text", "p_id" bigint, "p_status" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_id bigint;
BEGIN
    IF public.is_admin() IS NOT TRUE THEN
        RAISE EXCEPTION 'Administrator access required'
            USING ERRCODE = '42501';
    END IF;

    IF p_status IS NULL
       OR p_status NOT IN ('approved', 'rejected') THEN
        RAISE EXCEPTION 'Invalid review status'
            USING ERRCODE = '22023';
    END IF;

    IF p_type = 'student' THEN

        UPDATE public.studentleave
        SET status = p_status,
            reviewed_at = now(),
            reviewed_by = auth.uid()
        WHERE id = p_id
        AND status = 'pending'
        RETURNING id INTO v_id;

    ELSIF p_type = 'faculty' THEN

        UPDATE public.teacherleave
        SET status = p_status,
            reviewed_at = now(),
            reviewed_by = auth.uid()
        WHERE id = p_id
        AND status = 'pending'
        RETURNING id INTO v_id;

    ELSE
        RAISE EXCEPTION 'Invalid leave type'
            USING ERRCODE = '22023';
    END IF;

    IF v_id IS NULL THEN
        RAISE EXCEPTION 'Pending leave application not found'
            USING ERRCODE = 'P0002';
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'id', v_id,
        'status', p_status
    );
END;
$$;


ALTER FUNCTION "public"."review_leave"("p_type" "text", "p_id" bigint, "p_status" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."rls_auto_enable"() RETURNS "event_trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog'
    AS $$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$$;


ALTER FUNCTION "public"."rls_auto_enable"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_exam_marks"("p_rollno" "text", "p_semester" integer, "p_subjects" "text"[], "p_marks" integer[]) RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
    AS $$
BEGIN
    IF public.is_admin() IS NOT TRUE THEN
        RAISE EXCEPTION 'Administrator access required'
            USING ERRCODE = '42501';
    END IF;

    IF p_rollno IS NULL OR trim(p_rollno) = '' THEN
        RAISE EXCEPTION 'Roll number is required';
    END IF;

    IF p_semester IS NULL
       OR p_semester NOT BETWEEN 1 AND 8 THEN
        RAISE EXCEPTION 'Invalid semester';
    END IF;

    IF cardinality(p_subjects) IS DISTINCT FROM 5
       OR cardinality(p_marks) IS DISTINCT FROM 5 THEN
        RAISE EXCEPTION 'Exactly five subjects and marks are required';
    END IF;

    IF EXISTS (
        SELECT 1 FROM unnest(p_marks) AS m
        WHERE m IS NULL OR m < 0 OR m > 100
    ) THEN
        RAISE EXCEPTION 'Marks must be between 0 and 100';
    END IF;

    IF EXISTS (
        SELECT 1 FROM unnest(p_subjects) AS s
        WHERE s IS NULL OR trim(s) = ''
    ) THEN
        RAISE EXCEPTION 'Subject names are required';
    END IF;

    PERFORM pg_advisory_xact_lock(
        hashtext(p_rollno), p_semester
    );

    IF EXISTS (
        SELECT 1 FROM public.marks
        WHERE rollno = p_rollno
        AND semester = p_semester
    ) OR EXISTS (
        SELECT 1 FROM public.subject
        WHERE rollno = p_rollno
        AND semester = p_semester
    ) THEN
        RAISE EXCEPTION 'Examination record already exists';
    END IF;

    INSERT INTO public.subject (
        rollno, semester,
        subject1, subject2, subject3,
        subject4, subject5
    )
    VALUES (
        p_rollno, p_semester,
        p_subjects[1], p_subjects[2],
        p_subjects[3], p_subjects[4],
        p_subjects[5]
    );

    INSERT INTO public.marks (
        rollno, semester,
        marks1, marks2, marks3,
        marks4, marks5
    )
    VALUES (
        p_rollno, p_semester,
        p_marks[1], p_marks[2],
        p_marks[3], p_marks[4],
        p_marks[5]
    );
END;
$$;


ALTER FUNCTION "public"."save_exam_marks"("p_rollno" "text", "p_semester" integer, "p_subjects" "text"[], "p_marks" integer[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_registration"("p_full_name" "text", "p_role" "text", "p_person_id" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_user_id uuid;
    v_email text;
    v_registered_email text;
    v_request_id bigint;
BEGIN

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF p_role IS NULL
       OR p_role NOT IN ('student', 'teacher') THEN
        RAISE EXCEPTION 'Invalid registration role';
    END IF;

    IF p_full_name IS NULL
       OR length(trim(p_full_name)) NOT BETWEEN 1 AND 150 THEN
        RAISE EXCEPTION 'Valid full name is required';
    END IF;

    IF p_person_id IS NULL
       OR length(trim(p_person_id)) NOT BETWEEN 1 AND 50 THEN
        RAISE EXCEPTION 'Valid university ID is required';
    END IF;

    -- Prevent concurrent registration for the same account

    PERFORM pg_advisory_xact_lock(
        hashtextextended(v_user_id::text, 0)
    );

    -- Read verified email from Supabase Auth

    SELECT lower(trim(email))
    INTO v_email
    FROM auth.users
    WHERE id = v_user_id
    AND email_confirmed_at IS NOT NULL;

    IF v_email IS NULL THEN
        RAISE EXCEPTION 'Please verify your email first';
    END IF;

    -- Prevent duplicate profiles

    IF EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = v_user_id
    ) THEN
        RAISE EXCEPTION 'Account profile already exists';
    END IF;

    -- Validate existing university record

    IF p_role = 'student' THEN

        SELECT lower(trim(email))
        INTO v_registered_email
        FROM public.student
        WHERE rollno = trim(p_person_id)
        FOR UPDATE;

    ELSE

        SELECT lower(trim(email))
        INTO v_registered_email
        FROM public.teacher
        WHERE empid = trim(p_person_id)
        FOR UPDATE;

    END IF;

    IF v_registered_email IS NULL
       OR v_registered_email <> v_email THEN

        RAISE EXCEPTION
            'University ID and verified email could not be matched';

    END IF;

    -- Prevent duplicate linked accounts

    IF EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE
            (
                p_role = 'student'
                AND student_rollno = trim(p_person_id)
            )
            OR
            (
                p_role = 'teacher'
                AND faculty_empid = trim(p_person_id)
            )
    ) THEN
        RAISE EXCEPTION
            'University record is already linked to an account';
    END IF;

    -- Create pending profile

    INSERT INTO public.profiles (
        id,
        full_name,
        role,
        account_status
    )
    VALUES (
        v_user_id,
        trim(p_full_name),
        p_role,
        'pending'
    );

    -- Create registration request

    INSERT INTO public.registration_requests (
        user_id,
        full_name,
        email,
        requested_role,
        rollno,
        empid,
        status
    )
    VALUES (
        v_user_id,
        trim(p_full_name),
        v_email,
        p_role,

        CASE
            WHEN p_role = 'student'
            THEN trim(p_person_id)
            ELSE NULL
        END,

        CASE
            WHEN p_role = 'teacher'
            THEN trim(p_person_id)
            ELSE NULL
        END,

        'pending'
    )
    RETURNING id INTO v_request_id;

    RETURN jsonb_build_object(
        'success', true,
        'request_id', v_request_id,
        'status', 'pending',
        'message', 'Registration submitted for approval'
    );

END;
$$;


ALTER FUNCTION "public"."submit_registration"("p_full_name" "text", "p_role" "text", "p_person_id" "text") OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."collegefee" (
    "id" bigint NOT NULL,
    "rollno" "text",
    "course" "text",
    "branch" "text",
    "semester" "text",
    "total" numeric(12,2),
    "paid_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."collegefee" OWNER TO "postgres";


ALTER TABLE "public"."collegefee" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."collegefee_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."fee" (
    "course" "text" NOT NULL,
    "semester1" integer,
    "semester2" integer,
    "semester3" integer,
    "semester4" integer,
    "semester5" integer,
    "semester6" integer,
    "semester7" integer,
    "semester8" integer
);


ALTER TABLE "public"."fee" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."marks" (
    "rollno" "text" NOT NULL,
    "semester" integer NOT NULL,
    "marks1" integer,
    "marks2" integer,
    "marks3" integer,
    "marks4" integer,
    "marks5" integer,
    CONSTRAINT "marks_marks1_check" CHECK ((("marks1" >= 0) AND ("marks1" <= 100))),
    CONSTRAINT "marks_marks2_check" CHECK ((("marks2" >= 0) AND ("marks2" <= 100))),
    CONSTRAINT "marks_marks3_check" CHECK ((("marks3" >= 0) AND ("marks3" <= 100))),
    CONSTRAINT "marks_marks4_check" CHECK ((("marks4" >= 0) AND ("marks4" <= 100))),
    CONSTRAINT "marks_marks5_check" CHECK ((("marks5" >= 0) AND ("marks5" <= 100))),
    CONSTRAINT "marks_semester_check" CHECK ((("semester" >= 1) AND ("semester" <= 8)))
);


ALTER TABLE "public"."marks" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "full_name" "text",
    "role" "text" NOT NULL,
    "account_status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "student_rollno" "text",
    "faculty_empid" "text",
    CONSTRAINT "profiles_account_status_check" CHECK (("account_status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text", 'suspended'::"text"]))),
    CONSTRAINT "profiles_role_check" CHECK (("role" = ANY (ARRAY['admin'::"text", 'student'::"text", 'teacher'::"text"]))),
    CONSTRAINT "profiles_role_link_check" CHECK (((("role" = 'admin'::"text") AND ("student_rollno" IS NULL) AND ("faculty_empid" IS NULL)) OR (("role" = 'student'::"text") AND ("faculty_empid" IS NULL) AND (("account_status" <> 'approved'::"text") OR ("student_rollno" IS NOT NULL))) OR (("role" = 'teacher'::"text") AND ("student_rollno" IS NULL) AND (("account_status" <> 'approved'::"text") OR ("faculty_empid" IS NOT NULL)))))
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


ALTER TABLE "public"."registration_requests" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."registration_requests_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."student" (
    "rollno" "text" NOT NULL,
    "name" "text" NOT NULL,
    "fname" "text" NOT NULL,
    "dob" "date",
    "address" "text",
    "phone" "text",
    "email" "text",
    "class_x" numeric(5,2),
    "class_xii" numeric(5,2),
    "aadhar" "text",
    "course" "text" NOT NULL,
    "branch" "text" NOT NULL
);


ALTER TABLE "public"."student" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."studentleave" (
    "id" bigint NOT NULL,
    "rollno" "text",
    "leave_date" "date",
    "duration" "text",
    "reason" "text",
    "status" "text" DEFAULT 'approved'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "reviewed_at" timestamp with time zone,
    "reviewed_by" "uuid",
    CONSTRAINT "studentleave_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."studentleave" OWNER TO "postgres";


ALTER TABLE "public"."studentleave" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."studentleave_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."subject" (
    "rollno" "text" NOT NULL,
    "semester" integer NOT NULL,
    "subject1" "text",
    "subject2" "text",
    "subject3" "text",
    "subject4" "text",
    "subject5" "text",
    CONSTRAINT "subject_semester_check" CHECK ((("semester" >= 1) AND ("semester" <= 8)))
);


ALTER TABLE "public"."subject" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."teacher" (
    "empid" "text" NOT NULL,
    "name" "text" NOT NULL,
    "fname" "text" NOT NULL,
    "dob" "date",
    "address" "text",
    "phone" "text",
    "email" "text",
    "class_x" numeric(5,2),
    "class_xii" numeric(5,2),
    "aadhar" "text",
    "education" "text" NOT NULL,
    "department" "text" NOT NULL
);


ALTER TABLE "public"."teacher" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."teacherleave" (
    "id" bigint NOT NULL,
    "empid" "text",
    "leave_date" "date",
    "duration" "text",
    "reason" "text",
    "status" "text" DEFAULT 'approved'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "reviewed_at" timestamp with time zone,
    "reviewed_by" "uuid",
    CONSTRAINT "teacherleave_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."teacherleave" OWNER TO "postgres";


ALTER TABLE "public"."teacherleave" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."teacherleave_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE ONLY "public"."collegefee"
    ADD CONSTRAINT "collegefee_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."collegefee"
    ADD CONSTRAINT "collegefee_rollno_semester_key" UNIQUE ("rollno", "semester");



ALTER TABLE ONLY "public"."fee"
    ADD CONSTRAINT "fee_pkey" PRIMARY KEY ("course");



ALTER TABLE ONLY "public"."marks"
    ADD CONSTRAINT "marks_pkey" PRIMARY KEY ("rollno", "semester");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_faculty_empid_key" UNIQUE ("faculty_empid");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_student_rollno_key" UNIQUE ("student_rollno");



ALTER TABLE ONLY "public"."registration_requests"
    ADD CONSTRAINT "registration_requests_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."registration_requests"
    ADD CONSTRAINT "registration_requests_user_id_key" UNIQUE ("user_id");



ALTER TABLE ONLY "public"."student"
    ADD CONSTRAINT "student_aadhar_key" UNIQUE ("aadhar");



ALTER TABLE ONLY "public"."student"
    ADD CONSTRAINT "student_pkey" PRIMARY KEY ("rollno");



ALTER TABLE ONLY "public"."studentleave"
    ADD CONSTRAINT "studentleave_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."subject"
    ADD CONSTRAINT "subject_pkey" PRIMARY KEY ("rollno", "semester");



ALTER TABLE ONLY "public"."teacher"
    ADD CONSTRAINT "teacher_aadhar_key" UNIQUE ("aadhar");



ALTER TABLE ONLY "public"."teacher"
    ADD CONSTRAINT "teacher_pkey" PRIMARY KEY ("empid");



ALTER TABLE ONLY "public"."teacherleave"
    ADD CONSTRAINT "teacherleave_pkey" PRIMARY KEY ("id");



CREATE UNIQUE INDEX "registration_pending_faculty" ON "public"."registration_requests" USING "btree" ("empid") WHERE (("status" = 'pending'::"text") AND ("requested_role" = 'teacher'::"text"));



CREATE UNIQUE INDEX "registration_pending_student" ON "public"."registration_requests" USING "btree" ("rollno") WHERE (("status" = 'pending'::"text") AND ("requested_role" = 'student'::"text"));



ALTER TABLE ONLY "public"."collegefee"
    ADD CONSTRAINT "collegefee_rollno_fkey" FOREIGN KEY ("rollno") REFERENCES "public"."student"("rollno") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."marks"
    ADD CONSTRAINT "marks_rollno_fkey" FOREIGN KEY ("rollno") REFERENCES "public"."student"("rollno") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_faculty_empid_fkey" FOREIGN KEY ("faculty_empid") REFERENCES "public"."teacher"("empid") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_student_rollno_fkey" FOREIGN KEY ("student_rollno") REFERENCES "public"."student"("rollno") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."registration_requests"
    ADD CONSTRAINT "registration_requests_empid_fkey" FOREIGN KEY ("empid") REFERENCES "public"."teacher"("empid") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."registration_requests"
    ADD CONSTRAINT "registration_requests_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."registration_requests"
    ADD CONSTRAINT "registration_requests_rollno_fkey" FOREIGN KEY ("rollno") REFERENCES "public"."student"("rollno") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."registration_requests"
    ADD CONSTRAINT "registration_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."student"
    ADD CONSTRAINT "student_course_fee_fk" FOREIGN KEY ("course") REFERENCES "public"."fee"("course") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."studentleave"
    ADD CONSTRAINT "studentleave_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."studentleave"
    ADD CONSTRAINT "studentleave_rollno_fkey" FOREIGN KEY ("rollno") REFERENCES "public"."student"("rollno") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."subject"
    ADD CONSTRAINT "subject_rollno_fkey" FOREIGN KEY ("rollno") REFERENCES "public"."student"("rollno") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."teacherleave"
    ADD CONSTRAINT "teacherleave_empid_fkey" FOREIGN KEY ("empid") REFERENCES "public"."teacher"("empid") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."teacherleave"
    ADD CONSTRAINT "teacherleave_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE "public"."collegefee" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "collegefee_admin" ON "public"."collegefee" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "faculty_read_own_leaves" ON "public"."teacherleave" FOR SELECT TO "authenticated" USING (("empid" = "public"."get_my_empid"()));



ALTER TABLE "public"."fee" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "fee_admin" ON "public"."fee" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."marks" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "marks_admin" ON "public"."marks" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "profiles_admin" ON "public"."profiles" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "profiles_read_own" ON "public"."profiles" FOR SELECT TO "authenticated" USING (("id" = "auth"."uid"()));



CREATE POLICY "profiles_update_own_name" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("id" = "auth"."uid"())) WITH CHECK (("id" = "auth"."uid"()));



CREATE POLICY "registration_admin_read" ON "public"."registration_requests" FOR SELECT TO "authenticated" USING ("public"."is_admin"());



CREATE POLICY "registration_read_own" ON "public"."registration_requests" FOR SELECT TO "authenticated" USING (("user_id" = "auth"."uid"()));



ALTER TABLE "public"."registration_requests" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."student" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "student_admin" ON "public"."student" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "student_read_own_fees" ON "public"."collegefee" FOR SELECT TO "authenticated" USING (("rollno" = "public"."get_my_rollno"()));



CREATE POLICY "student_read_own_leaves" ON "public"."studentleave" FOR SELECT TO "authenticated" USING (("rollno" = "public"."get_my_rollno"()));



CREATE POLICY "student_read_own_marks" ON "public"."marks" FOR SELECT TO "authenticated" USING (("rollno" = "public"."get_my_rollno"()));



CREATE POLICY "student_read_own_subjects" ON "public"."subject" FOR SELECT TO "authenticated" USING (("rollno" = "public"."get_my_rollno"()));



ALTER TABLE "public"."studentleave" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "studentleave_admin" ON "public"."studentleave" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."subject" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "subject_admin" ON "public"."subject" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."teacher" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "teacher_admin" ON "public"."teacher" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."teacherleave" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "teacherleave_admin" ON "public"."teacherleave" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



REVOKE ALL ON FUNCTION "public"."apply_for_leave"("p_leave_date" "date", "p_duration" "text", "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."apply_for_leave"("p_leave_date" "date", "p_duration" "text", "p_reason" "text") TO "service_role";
GRANT ALL ON FUNCTION "public"."apply_for_leave"("p_leave_date" "date", "p_duration" "text", "p_reason" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."approve_registration"("p_request_id" bigint) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."approve_registration"("p_request_id" bigint) TO "service_role";
GRANT ALL ON FUNCTION "public"."approve_registration"("p_request_id" bigint) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_dashboard_stats"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_dashboard_stats"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_dashboard_stats"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_faculty_profile"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_faculty_profile"() TO "service_role";
GRANT ALL ON FUNCTION "public"."get_faculty_profile"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_my_empid"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_empid"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_empid"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_my_exam_results"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_exam_results"() TO "service_role";
GRANT ALL ON FUNCTION "public"."get_my_exam_results"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_my_fee_details"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_fee_details"() TO "service_role";
GRANT ALL ON FUNCTION "public"."get_my_fee_details"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_my_leaves"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_leaves"() TO "service_role";
GRANT ALL ON FUNCTION "public"."get_my_leaves"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_my_profile"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_profile"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_profile"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_my_role"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_role"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_role"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_my_rollno"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_my_rollno"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_rollno"() TO "service_role";



GRANT ALL ON TABLE "public"."registration_requests" TO "service_role";
GRANT SELECT ON TABLE "public"."registration_requests" TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_registration_requests"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_registration_requests"() TO "service_role";
GRANT ALL ON FUNCTION "public"."get_registration_requests"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_student_profile"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_student_profile"() TO "service_role";
GRANT ALL ON FUNCTION "public"."get_student_profile"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."is_admin"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_admin"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_admin"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_staff"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_staff"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_staff"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."record_fee_payment"("p_rollno" "text", "p_semester" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."record_fee_payment"("p_rollno" "text", "p_semester" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."record_fee_payment"("p_rollno" "text", "p_semester" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."reject_registration"("p_request_id" bigint, "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reject_registration"("p_request_id" bigint, "p_reason" "text") TO "service_role";
GRANT ALL ON FUNCTION "public"."reject_registration"("p_request_id" bigint, "p_reason" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."review_leave"("p_type" "text", "p_id" bigint, "p_status" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."review_leave"("p_type" "text", "p_id" bigint, "p_status" "text") TO "service_role";
GRANT ALL ON FUNCTION "public"."review_leave"("p_type" "text", "p_id" bigint, "p_status" "text") TO "authenticated";



GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "anon";
GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_exam_marks"("p_rollno" "text", "p_semester" integer, "p_subjects" "text"[], "p_marks" integer[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_exam_marks"("p_rollno" "text", "p_semester" integer, "p_subjects" "text"[], "p_marks" integer[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."save_exam_marks"("p_rollno" "text", "p_semester" integer, "p_subjects" "text"[], "p_marks" integer[]) TO "service_role";



REVOKE ALL ON FUNCTION "public"."submit_registration"("p_full_name" "text", "p_role" "text", "p_person_id" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_registration"("p_full_name" "text", "p_role" "text", "p_person_id" "text") TO "service_role";
GRANT ALL ON FUNCTION "public"."submit_registration"("p_full_name" "text", "p_role" "text", "p_person_id" "text") TO "authenticated";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."collegefee" TO "authenticated";
GRANT ALL ON TABLE "public"."collegefee" TO "service_role";



GRANT ALL ON SEQUENCE "public"."collegefee_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."collegefee_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."collegefee_id_seq" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."fee" TO "authenticated";
GRANT ALL ON TABLE "public"."fee" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."marks" TO "authenticated";
GRANT ALL ON TABLE "public"."marks" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT UPDATE("full_name") ON TABLE "public"."profiles" TO "authenticated";



GRANT ALL ON SEQUENCE "public"."registration_requests_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."registration_requests_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."registration_requests_id_seq" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN ON TABLE "public"."student" TO "authenticated";
GRANT ALL ON TABLE "public"."student" TO "service_role";



GRANT UPDATE("rollno") ON TABLE "public"."student" TO "authenticated";



GRANT UPDATE("name") ON TABLE "public"."student" TO "authenticated";



GRANT UPDATE("fname") ON TABLE "public"."student" TO "authenticated";



GRANT UPDATE("dob") ON TABLE "public"."student" TO "authenticated";



GRANT UPDATE("address") ON TABLE "public"."student" TO "authenticated";



GRANT UPDATE("phone") ON TABLE "public"."student" TO "authenticated";



GRANT UPDATE("email") ON TABLE "public"."student" TO "authenticated";



GRANT UPDATE("class_x") ON TABLE "public"."student" TO "authenticated";



GRANT UPDATE("class_xii") ON TABLE "public"."student" TO "authenticated";



GRANT UPDATE("course") ON TABLE "public"."student" TO "authenticated";



GRANT UPDATE("branch") ON TABLE "public"."student" TO "authenticated";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."studentleave" TO "authenticated";
GRANT ALL ON TABLE "public"."studentleave" TO "service_role";



GRANT ALL ON SEQUENCE "public"."studentleave_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."studentleave_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."studentleave_id_seq" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."subject" TO "authenticated";
GRANT ALL ON TABLE "public"."subject" TO "service_role";



GRANT SELECT,INSERT,DELETE,MAINTAIN ON TABLE "public"."teacher" TO "authenticated";
GRANT ALL ON TABLE "public"."teacher" TO "service_role";



GRANT UPDATE("empid") ON TABLE "public"."teacher" TO "authenticated";



GRANT UPDATE("name") ON TABLE "public"."teacher" TO "authenticated";



GRANT UPDATE("fname") ON TABLE "public"."teacher" TO "authenticated";



GRANT UPDATE("dob") ON TABLE "public"."teacher" TO "authenticated";



GRANT UPDATE("address") ON TABLE "public"."teacher" TO "authenticated";



GRANT UPDATE("phone") ON TABLE "public"."teacher" TO "authenticated";



GRANT UPDATE("email") ON TABLE "public"."teacher" TO "authenticated";



GRANT UPDATE("class_x") ON TABLE "public"."teacher" TO "authenticated";



GRANT UPDATE("class_xii") ON TABLE "public"."teacher" TO "authenticated";



GRANT UPDATE("education") ON TABLE "public"."teacher" TO "authenticated";



GRANT UPDATE("department") ON TABLE "public"."teacher" TO "authenticated";



GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."teacherleave" TO "authenticated";
GRANT ALL ON TABLE "public"."teacherleave" TO "service_role";



GRANT ALL ON SEQUENCE "public"."teacherleave_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."teacherleave_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."teacherleave_id_seq" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";







