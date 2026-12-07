
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  GraduationCap,
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  X,
} from "lucide-react";

import {
  getStudents,
  deleteStudent,
} from "../../services/studentService";

const PAGE_SIZE = 20;

export default function Students() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [course, setCourse] = useState("");
  const [branch, setBranch] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getStudents(page, PAGE_SIZE);
      setStudents(data);
    } catch {
      setError("Unable to load student records.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    const timer = setTimeout(() => { void loadStudents(); }, 0);
    return () => clearTimeout(timer);
  }, [loadStudents]);

  const courses = [...new Set(students.map((s) => s.course))]
    .filter(Boolean).sort();

  const branches = [...new Set(students.map((s) => s.branch))]
    .filter(Boolean).sort();

  const filteredStudents = students.filter((student) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      student.name?.toLowerCase().includes(query) ||
      student.rollno?.toLowerCase().includes(query);

    return (
      matchesSearch &&
      (!course || student.course === course) &&
      (!branch || student.branch === branch)
    );
  });

  const handleDelete = async () => {
    if (!selectedStudent) return;

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      await deleteStudent(selectedStudent.rollno);
      setSelectedStudent(null);
      setSuccess("Student deleted successfully.");

      if (students.length === 1 && page > 0) {
        setPage(page - 1);
      } else {
        await loadStudents();
      }
    } catch (err) {
      setSelectedStudent(null);

      setError(
        err.response?.status === 409
          ? "Cannot delete this student because associated academic, leave or fee records exist."
          : "Unable to delete student."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            Student Management
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage registered students and academic information.
          </p>
        </div>

        <Link
          to="/students/add"
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus size={18} />
          Add Student
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Students on this page", students.length],
          ["Courses on this page", courses.length],
          ["Branches on this page", branches.length],
        ].map(([title, value]) => (
          <div
            key={title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"
          >
            <GraduationCap className="mb-3 text-indigo-600" />
            <p className="text-sm text-slate-500">{title}</p>
            <p className="mt-2 text-3xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      {error && (
        <div role="alert" className="flex gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-soft">

        <div className="flex flex-wrap gap-3 border-b border-slate-200 p-5">

          <div className="relative min-w-48 flex-1">
            <Search
              size={18}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              aria-label="Search current page"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search current page..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <select
            aria-label="Filter course"
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
          >
            <option value="">All Courses</option>
            {courses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <select
            aria-label="Filter branch"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
          >
            <option value="">All Branches</option>
            {branches.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <button
            onClick={loadStudents}
            disabled={loading}
            aria-label="Refresh students"
            className="rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm">

            <thead className="bg-slate-50 text-slate-600">
              <tr>
                {[
                  "Roll Number",
                  "Student Name",
                  "Course",
                  "Branch",
                  "Phone",
                  "Actions",
                ].map((heading) => (
                  <th key={heading} className="px-5 py-4 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {loading ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-500">
                    Loading students...
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-500">
                    {error ? "Unable to display students." : "No matching students found."}
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student.rollno} className="hover:bg-slate-50">

                    <td className="px-5 py-4 font-medium text-indigo-600">
                      {student.rollno}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                          {student.name?.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <p className="font-semibold">{student.name}</p>
                          <p className="text-xs text-slate-500">
                            {student.email || "No email"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">{student.course}</td>
                    <td className="px-5 py-4">{student.branch}</td>
                    <td className="px-5 py-4">{student.phone || "—"}</td>

                    <td className="px-5 py-4">
                      <div className="flex gap-2">

                        <Link
                          to={`/students/${encodeURIComponent(student.rollno)}`}
                          title="View student"
                          aria-label="View student"
                          className="rounded-lg bg-indigo-50 p-2 text-indigo-600 hover:bg-indigo-100"
                        >
                          <Eye size={17} />
                        </Link>

                        <Link
                          to={`/students/${encodeURIComponent(student.rollno)}/edit`}
                          title="Edit student"
                          aria-label="Edit student"
                          className="rounded-lg bg-amber-50 p-2 text-amber-600 hover:bg-amber-100"
                        >
                          <Pencil size={17} />
                        </Link>

                        <button
                          onClick={() => setSelectedStudent(student)}
                          title="Delete student"
                          aria-label="Delete student"
                          className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100"
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 p-5">

          <p className="text-sm text-slate-500">
            Showing {filteredStudents.length} records on page {page + 1}
          </p>

          <div className="flex items-center gap-3">
            <button
              disabled={page === 0 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border p-2 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>

            <span className="text-sm font-medium">{page + 1}</span>

            <button
              disabled={students.length < PAGE_SIZE || loading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border p-2 disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {selectedStudent && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-5">

          <div role="dialog" aria-modal="true" aria-labelledby="delete-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">

            <div className="flex justify-between">
              <div className="rounded-xl bg-red-50 p-3 text-red-600">
                <Trash2 size={25} />
              </div>

              <button
                disabled={deleting}
                onClick={() => setSelectedStudent(null)}
                aria-label="Close dialog"
              >
                <X size={22} />
              </button>
            </div>

            <h2 id="delete-title" className="mt-5 text-xl font-bold">
              Delete Student?
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Are you sure you want to permanently delete{" "}
              <strong>{selectedStudent.name}</strong>?
              This action cannot be undone. Students with associated
              records cannot be deleted.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                disabled={deleting}
                onClick={() => setSelectedStudent(null)}
                className="rounded-lg border px-4 py-2.5 text-sm"
              >
                Cancel
              </button>

              <button
                disabled={deleting}
                onClick={handleDelete}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm text-white disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete Student"}
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
