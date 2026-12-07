import { useFormDraft, readDraft, clearDraft } from "../../hooks/useFormDraft";

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, UserRound, Users } from "lucide-react";

import {
  createFaculty,
  getFaculty,
  updateFaculty,
} from "../../services/facultyService";

const initialForm = {
  empid: "",
  name: "",
  fname: "",
  dob: "",
  address: "",
  phone: "",
  email: "",
  class_x: "",
  class_xii: "",
  education: "",
  department: "",
};

export default function FacultyForm() {
  const { empid } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(empid);

  const draftKey = "faculty-form:" + (empid || "new");
  const [form, saveDraft, setForm] = useFormDraft(draftKey, initialForm);
  const [loading, setLoading] = useState(isEdit);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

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

      getFaculty(empid)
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
          setError("Unable to load faculty details.");
          setLoadFailed(true);
        })
        .finally(() => { if (active) setLoading(false); });
    }, 0);
    return () => { active = false; clearTimeout(timer); };
  }, [empid, isEdit, draftKey, setForm]);

  const discardDraft = () => { clearDraft(draftKey); window.location.reload(); };

  const handleChange = (e) => {
    saveDraft((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError("");

    const payload = {
      ...form,
      empid: form.empid.trim(),
      name: form.name.trim(),
      fname: form.fname.trim(),
      education: form.education.trim(),
      department: form.department.trim(),
      dob: form.dob || null,
      class_x: form.class_x === "" ? null : Number(form.class_x),
      class_xii: form.class_xii === "" ? null : Number(form.class_xii),
    };

    try {
      if (isEdit) {
        await updateFaculty(empid, payload);
      } else {
        await createFaculty(payload);
      }

      clearDraft(draftKey);
      navigate("/faculty");
    } catch (err) {
      setError(
        err.response?.status === 409
          ? "A faculty with this employee ID already exists, or a database constraint was violated."
          : err.response?.status === 400
          ? "Please check all entered faculty information."
          : "Unable to save faculty details."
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
    return <p className="p-8 text-slate-500">Loading faculty...</p>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      <Link
        to="/faculty"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft size={18} />
        Back to Faculty
      </Link>

      <div>
        <h1 className="text-3xl font-bold">
          {isEdit ? "Edit Faculty" : "Register New Faculty"}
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

              {field("empid", "Employee ID", {
                required: true,
                disabled: isEdit,
                maxLength: 50,
                pattern: "[A-Za-z0-9_-]+",
              })}

              {field("name", "Faculty Name", {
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
              <Users className="text-indigo-600" />
              Professional Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">

              {field("education", "Education", {
                required: true,
                maxLength: 100,
                placeholder: "e.g. M.Tech, Ph.D.",
              })}

              {field("department", "Department", {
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
              to="/faculty"
              className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-medium"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Save size={18} />

              {saving
                ? "Saving..."
                : isEdit
                ? "Save Changes"
                : "Register Faculty"}
            </button>

          </div>
        </form>
      )}
    </div>
  );
}


