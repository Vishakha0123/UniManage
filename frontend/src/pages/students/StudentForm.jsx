import { useFormDraft, readDraft, clearDraft } from "../../hooks/useFormDraft";

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, UserRound, GraduationCap } from "lucide-react";

import {
  createStudent,
  getStudent,
  updateStudent,
} from "../../services/studentService";

import { getFeeStructures } from "../../services/feeService";

const initialForm = {
  rollno: "",
  name: "",
  fname: "",
  dob: "",
  address: "",
  phone: "",
  email: "",
  class_x: "",
  class_xii: "",
  course: "",
  branch: "",
};

export default function StudentForm() {
  const { rollno } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(rollno);

  const draftKey = "student-form:" + (rollno || "new");
  const [form, saveDraft, setForm] = useFormDraft(draftKey, initialForm);
  const [loading, setLoading] = useState(isEdit);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [courses, setCourses] = useState([]);
  const [courseLoading, setCourseLoading] = useState(true);
  const [courseError, setCourseError] = useState("");
  const [courseRetry, setCourseRetry] = useState(0);
  useEffect(() => {
    let active = true;
    getFeeStructures().then((rows) => {
      if (!active) return;
      const names = [...new Set(rows.map(row => row.course).filter(Boolean))];
      setCourses(names);
      setCourseError(names.length ? "" : "No courses are configured in Fee Structures.");
    }).catch(() => {
      if (active) setCourseError("Unable to load courses. Please retry.");
    }).finally(() => { if (active) setCourseLoading(false); });
    return () => { active = false; };
  }, [courseRetry]);

  // Match older drafts to the official spelling, without modifying other fields.
  const selectedCourse = courses.find(c => c === form.course) ||
    courses.find(c => c.toLowerCase() === form.course.trim().toLowerCase()) || "";

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (!isEdit) {
        setForm(readDraft(draftKey, initialForm));
        setLoading(false);
        setLoadFailed(false);
        return;
      }

      setLoading(true);
      setLoadFailed(false);
      setError("");

      getStudent(rollno)
        .then((data) => {
          if (!active) return;
          setForm(
            readDraft(draftKey, Object.fromEntries(
              Object.keys(initialForm).map((key) => [
                key,
                data[key] ?? "",
              ])
            ))
          );
        })
        .catch(() => {
          if (!active) return;
          setError("Unable to load student details.");
          setLoadFailed(true);
        })
        .finally(() => { if (active) setLoading(false); });
    }, 0);
    return () => { active = false; clearTimeout(timer); };
  }, [rollno, isEdit, draftKey, setForm]);

  const discardDraft = () => { clearDraft(draftKey); window.location.reload(); };

  const handleChange = (e) => {
    saveDraft((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (courseLoading || courseError || !selectedCourse) {
      setError("Select a supported course before saving.");
      return;
    }
    setSaving(true);
    setError("");

    const payload = {
      ...form,
      rollno: form.rollno.trim(),
      name: form.name.trim(),
      fname: form.fname.trim(),
      course: selectedCourse,
      branch: form.branch.trim(),
      dob: form.dob || null,
      class_x: form.class_x === "" ? null : Number(form.class_x),
      class_xii: form.class_xii === "" ? null : Number(form.class_xii),
    };

    try {
      if (isEdit) {
        await updateStudent(rollno, payload);
      } else {
        await createStudent(payload);
      }

      clearDraft(draftKey);
      navigate("/students");
    } catch (err) {
      setError(
        err.response?.status === 409
          ? "A student with this roll number already exists, or a database constraint was violated."
          : err.response?.status === 400
          ? "Please check all entered student information."
          : "Unable to save student details."
      );
    } finally {
      setSaving(false);
    }
  };

  const field = (name, label, options = {}) => (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {label}
        {options.required && (
          <span className="ml-1 text-red-500">*</span>
        )}
      </label>

      <input
        id={name}
        name={name}
        value={form[name]}
        onChange={handleChange}
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
        {...options}
      />
    </div>
  );

  if (loading) {
    return <p className="p-8 text-slate-500">Loading student...</p>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      <Link
        to="/students"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft size={18} />
        Back to Students
      </Link>

      <div>
        <h1 className="text-3xl font-bold">
          {isEdit ? "Edit Student" : "Register New Student"}
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Enter personal and academic information.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loadFailed && (
        <form onSubmit={handleSubmit} className="space-y-6">
          <button type="button" onClick={discardDraft} className="text-sm text-indigo-500">Clear draft</button>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">

            <h2 className="mb-6 flex items-center gap-3 text-lg font-bold">
              <UserRound className="text-indigo-600" />
              Personal Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">

              {field("rollno", "Roll Number", {
                required: true,
                disabled: isEdit,
                maxLength: 50,
                pattern: "[A-Za-z0-9_-]+",
              })}

              {field("name", "Student Name", {
                required: true,
                maxLength: 150,
              })}

              {field("fname", "Father's Name", {
                required: true,
                maxLength: 150,
              })}

              {field("dob", "Date of Birth", {
                type: "date",
              })}

              {field("phone", "Phone Number", {
                type: "tel",
                pattern: "[0-9]{10}",
                maxLength: 10,
              })}

              {field("email", "Email Address", {
                type: "email",
                maxLength: 254,
              })}

              <div className="md:col-span-2">
                <label htmlFor="address" className="mb-2 block text-sm font-medium">
                  Address
                </label>

                <textarea
                  id="address"
                  name="address"
                  rows={3}
                  maxLength={500}
                  value={form.address}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 p-4 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">

            <h2 className="mb-6 flex items-center gap-3 text-lg font-bold">
              <GraduationCap className="text-indigo-600" />
              Academic Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">

              <div>
                <label htmlFor="course" className="mb-2 block text-sm font-medium">Course <span className="text-red-500">*</span></label>
                <select id="course" name="course" required value={selectedCourse}
                  onChange={handleChange} disabled={courseLoading || Boolean(courseError)}
                  className="app-surface w-full rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-400 disabled:opacity-60">
                  <option value="">{courseLoading ? "Loading courses..." : "Select course"}</option>
                  {courses.map(course => <option key={course} value={course}>{course}</option>)}
                </select>
                {courseError && <div role="alert" className="mt-2 text-sm text-red-500">{courseError} <button type="button" className="underline" onClick={() => { setCourseLoading(true); setCourseError(""); setCourseRetry(n => n + 1); }}>Retry</button></div>}
                {!courseLoading && !courseError && form.course && !selectedCourse && <p className="mt-2 text-sm text-amber-600">Your saved course is no longer supported. Select an available course.</p>}
              </div>

              {field("branch", "Branch", {
                required: true,
                maxLength: 100,
                placeholder: "e.g. Computer Science",
              })}

              {field("class_x", "Class X Percentage", {
                type: "number",
                min: 0,
                max: 100,
                step: 0.01,
              })}

              {field("class_xii", "Class XII Percentage", {
                type: "number",
                min: 0,
                max: 100,
                step: 0.01,
              })}

            </div>
          </section>

          <div className="flex justify-end gap-3">

            <Link
              to="/students"
              className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-medium"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving || courseLoading || Boolean(courseError) || !selectedCourse}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Save size={18} />

              {saving
                ? "Saving..."
                : isEdit
                ? "Save Changes"
                : "Register Student"}
            </button>

          </div>
        </form>
      )}
    </div>
  );
}
