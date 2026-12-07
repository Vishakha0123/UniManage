import { useFormDraft, clearDraft } from "../../hooks/useFormDraft";

import { useState } from "react";

import {
  ClipboardList,
  GraduationCap,
  Search,
  Save,
  BookOpen,
  Award,
} from "lucide-react";

import {
  saveExam,
  getResults,
} from "../../services/examService";

import { getStudent } from "../../services/studentService";

const initialForm = {
  rollno: "",
  semester: 1,
  subjects: ["", "", "", "", ""],
  marks: ["", "", "", "", ""],
};

const inputClass =
  "w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

export default function Examinations() {

  const [tab, setTab] = useState("entry");
  const [form, setForm, resetForm] = useFormDraft("exam", initialForm);
  const [rollno, setRollno] = useState("");
  const [student, setStudent] = useState(null);
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const total = form.marks.reduce(
    (sum, mark) => sum + Number(mark || 0),
    0
  );

  const complete = form.marks.every(
    (mark) =>
      mark !== "" &&
      Number.isInteger(Number(mark)) &&
      Number(mark) >= 0 &&
      Number(mark) <= 100
  );

  const updateArray = (field, index, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: previous[field].map((item, i) =>
        i === index ? value : item
      ),
    }));
  };

  const switchTab = (value) => {
    setTab(value);
    setError("");
    setSuccess("");
  };

  const handleSave = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {

      await saveExam({
        rollno: form.rollno.trim(),
        semester: Number(form.semester),
        subjects: form.subjects.map((s) => s.trim()),
        marks: form.marks.map(Number),
      });

      setSuccess("Examination marks saved successfully.");
      clearDraft("exam"); resetForm(initialForm);
      setResults([]);
      setStudent(null);
      setSearched(false);

    } catch (err) {

      setError(
        err.response?.status === 409
          ? "An examination record already exists for this semester, or the student ID is invalid."
          : err.response?.status === 400
          ? "Invalid examination information or duplicate record."
          : "Unable to save examination marks."
      );

    } finally {
      setSaving(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");
    setStudent(null);
    setResults([]);
    setSearched(false);

    try {

      const id = rollno.trim();

      const [studentData, resultData] = await Promise.all([
        getStudent(id),
        getResults(id),
      ]);

      setStudent(studentData);
      setResults(resultData);
      setSearched(true);

    } catch (err) {

      setError(
        err.response?.status === 404
          ? "Student not found. Check the roll number."
          : "Unable to retrieve examination results."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          Examination Management
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Manage academic marks and semester-wise results.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2">

        {[
          ["entry", "Enter Marks", ClipboardList],
          ["results", "View Results", GraduationCap],
        ].map(([value, label, Icon]) => (
          <button
            key={value}
            disabled={saving || loading}
            onClick={() => switchTab(value)}
            className={`flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold ${
              tab === value
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}

      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {tab === "entry" && (

        <form onSubmit={handleSave} className="space-y-6">

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">

            <h2 className="mb-6 flex items-center gap-2 text-lg font-bold">
              <GraduationCap className="text-indigo-600" />
              Student Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">

              <div>
                <label htmlFor="exam-rollno" className="mb-2 block text-sm font-medium">
                  Roll Number
                </label>

                <input
                  id="exam-rollno"
                  required
                  maxLength={50}
                  value={form.rollno}
                  onChange={(e) =>
                    setForm({ ...form, rollno: e.target.value })
                  }
                  placeholder="Enter student roll number"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="semester" className="mb-2 block text-sm font-medium">
                  Semester
                </label>

                <select
                  id="semester"
                  value={form.semester}
                  onChange={(e) =>
                    setForm({ ...form, semester: Number(e.target.value) })
                  }
                  className={inputClass}
                >
                  {Array.from({ length: 8 }, (_, i) => i + 1)
                    .map((semester) => (
                      <option key={semester} value={semester}>
                        Semester {semester}
                      </option>
                    ))}
                </select>
              </div>

            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">

            <h2 className="mb-2 flex items-center gap-2 text-lg font-bold">
              <BookOpen className="text-indigo-600" />
              Subjects and Marks
            </h2>

            <p className="mb-6 text-sm text-slate-500">
              Enter five subjects. Each subject carries 100 marks.
            </p>

            <div className="space-y-4">

              {form.subjects.map((subject, index) => (
                <div
                  key={index}
                  className="grid items-center gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-[40px_1fr_150px]"
                >

                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 font-semibold text-indigo-700">
                    {index + 1}
                  </div>

                  <input
                    required
                    maxLength={150}
                    aria-label={`Subject ${index + 1}`}
                    value={subject}
                    onChange={(e) =>
                      updateArray("subjects", index, e.target.value)
                    }
                    placeholder={`Subject ${index + 1}`}
                    className={`${inputClass} bg-white`}
                  />

                  <input
                    required
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    aria-label={`Marks for subject ${index + 1}`}
                    value={form.marks[index]}
                    onChange={(e) =>
                      updateArray("marks", index, e.target.value)
                    }
                    placeholder="Marks / 100"
                    className={`${inputClass} bg-white`}
                  />

                </div>
              ))}

            </div>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">

            <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-6">
              <p className="text-sm font-medium text-indigo-700">
                Total Marks Entered
              </p>

              <p className="mt-2 text-3xl font-bold text-indigo-900">
                {total} / 500
              </p>
            </div>

            <div className="rounded-2xl border border-green-100 bg-green-50 p-6">
              <p className="text-sm font-medium text-green-700">
                Percentage
              </p>

              <p className="mt-2 text-3xl font-bold text-green-900">
                {complete ? `${(total / 5).toFixed(2)}%` : "—"}
              </p>
            </div>

          </div>

          <div className="flex justify-end gap-3">

            <button
              type="button"
              disabled={saving}
              onClick={() => {
                clearDraft("exam"); resetForm(initialForm);
                setError("");
                setSuccess("");
              }}
              className="rounded-xl border bg-white px-6 py-3 text-sm font-medium"
            >
              Reset
            </button>

            <button
              type="submit"
              disabled={saving || !complete}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Save size={18} />
              {saving ? "Saving..." : "Save Examination Marks"}
            </button>

          </div>
        </form>
      )}

      {tab === "results" && (
        <div className="space-y-6">

          <form
            onSubmit={handleSearch}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft"
          >

            <h2 className="mb-4 text-lg font-bold">
              Search Student Results
            </h2>

            <div className="flex flex-wrap gap-3">

              <input
                required
                maxLength={50}
                aria-label="Student roll number"
                value={rollno}
                onChange={(e) => setRollno(e.target.value)}
                placeholder="Enter student roll number"
                className={`${inputClass} min-w-48 flex-1`}
              />

              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                <Search size={18} />
                {loading ? "Searching..." : "Search Results"}
              </button>

            </div>
          </form>

          {student && (

            <div className="rounded-2xl bg-gradient-to-br from-indigo-700 to-violet-700 p-7 text-white">

              <GraduationCap size={32} />

              <h2 className="mt-4 text-2xl font-bold">
                {student.name}
              </h2>

              <p className="mt-2 text-indigo-200">
                Roll Number: {student.rollno}
              </p>

              <p className="mt-1 text-sm text-indigo-100">
                {student.course} · {student.branch}
              </p>

            </div>
          )}

          {searched && results.length === 0 && (

            <div className="rounded-2xl border bg-white p-12 text-center text-slate-500">
              No examination results found for this student.
            </div>
          )}

          {results.map((result) => (

            <section
              key={result.semester}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft"
            >

              <div className="flex items-center justify-between border-b p-5">

                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <Award className="text-indigo-600" />
                  Semester {result.semester}
                </h2>

                <span className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">
                  {result.percentage == null
                    ? "Incomplete"
                    : `${result.percentage.toFixed(2)}%`}
                </span>

              </div>

              <div className="overflow-x-auto">

                <table className="w-full text-left text-sm">

                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="p-4">Subject</th>
                      <th className="p-4">Marks Obtained</th>
                      <th className="p-4">Maximum Marks</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {result.subjects.map((subject, index) => (
                      <tr key={index}>
                        <td className="p-4 font-medium">
                          {subject || "Not available"}
                        </td>

                        <td className="p-4">
                          {result.marks[index] ?? "—"}
                        </td>

                        <td className="p-4">100</td>
                      </tr>
                    ))}

                  </tbody>

                  <tfoot className="bg-slate-50 font-bold">
                    <tr>
                      <td className="p-4">Total</td>
                      <td className="p-4">
                        {result.totalMarks ?? "Incomplete"}
                      </td>
                      <td className="p-4">500</td>
                    </tr>
                  </tfoot>

                </table>
              </div>
            </section>
          ))}

        </div>
      )}

    </div>
  );
}
