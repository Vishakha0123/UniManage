
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  GraduationCap,
  UserRound,
} from "lucide-react";

import { getStudent } from "../../services/studentService";

export default function StudentDetails() {
  const { rollno } = useParams();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      setStudent(null);

      getStudent(rollno)
        .then((data) => { if (active) setStudent(data); })
        .catch(() => active && setError("Unable to retrieve student profile."))
        .finally(() => { if (active) setLoading(false); });
    }, 0);
    return () => { active = false; clearTimeout(timer); };
  }, [rollno]);

  const detail = (label, value) => (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 break-words font-medium text-slate-900">
        {value ?? "Not provided"}
      </p>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      <Link
        to="/students"
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft size={18} />
        Back to Students
      </Link>

      {loading && <p>Loading student profile...</p>}

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {student && !loading && (
        <>
          <div className="rounded-2xl bg-gradient-to-br from-indigo-700 to-violet-700 p-8 text-white">

            <div className="flex flex-wrap items-center gap-5">

              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/20 text-3xl font-bold">
                {student.name?.charAt(0).toUpperCase()}
              </div>

              <div className="flex-1">
                <h1 className="text-3xl font-bold">{student.name}</h1>

                <p className="mt-2 text-indigo-200">
                  Roll Number: {student.rollno}
                </p>

                <p className="mt-1 text-sm text-indigo-100">
                  {student.course} · {student.branch}
                </p>
              </div>

              <Link
                to={`/students/${encodeURIComponent(rollno)}/edit`}
                className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-900"
              >
                <Pencil size={17} />
                Edit Profile
              </Link>

            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">

            <h2 className="mb-6 flex items-center gap-2 text-lg font-bold">
              <UserRound className="text-indigo-600" />
              Personal Information
            </h2>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {detail("Full Name", student.name)}
              {detail("Father's Name", student.fname)}
              {detail("Date of Birth", student.dob)}
              {detail("Phone Number", student.phone || null)}
              {detail("Email Address", student.email || null)}
              {detail("Address", student.address || null)}
            </div>

          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">

            <h2 className="mb-6 flex items-center gap-2 text-lg font-bold">
              <GraduationCap className="text-indigo-600" />
              Academic Information
            </h2>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {detail("Roll Number", student.rollno)}
              {detail("Course", student.course)}
              {detail("Branch", student.branch)}

              {detail(
                "Class X Percentage",
                student.class_x == null ? null : `${student.class_x}%`
              )}

              {detail(
                "Class XII Percentage",
                student.class_xii == null ? null : `${student.class_xii}%`
              )}
            </div>

          </section>
        </>
      )}
    </div>
  );
}
