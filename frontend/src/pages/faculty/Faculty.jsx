
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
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
  getFacultyList,
  deleteFaculty,
} from "../../services/facultyService";

const PAGE_SIZE = 20;

export default function Faculty() {
  const [facultyList, setFacultyList] = useState([]);
  const [search, setSearch] = useState("");
  const [education, setEducation] = useState("");
  const [department, setDepartment] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadFacultyList = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getFacultyList(page, PAGE_SIZE);
      setFacultyList(data);
    } catch {
      setError("Unable to load faculty records.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    const timer = setTimeout(() => { void loadFacultyList(); }, 0);
    return () => clearTimeout(timer);
  }, [loadFacultyList]);

  const qualifications = [...new Set(facultyList.map((s) => s.education))]
    .filter(Boolean).sort();

  const departments = [...new Set(facultyList.map((s) => s.department))]
    .filter(Boolean).sort();

  const filteredFaculty = facultyList.filter((faculty) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      faculty.name?.toLowerCase().includes(query) ||
      faculty.empid?.toLowerCase().includes(query);

    return (
      matchesSearch &&
      (!education || faculty.education === education) &&
      (!department || faculty.department === department)
    );
  });

  const handleDelete = async () => {
    if (!selectedFaculty) return;

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      await deleteFaculty(selectedFaculty.empid);
      setSelectedFaculty(null);
      setSuccess("Faculty deleted successfully.");

      if (facultyList.length === 1 && page > 0) {
        setPage(page - 1);
      } else {
        await loadFacultyList();
      }
    } catch (err) {
      setSelectedFaculty(null);

      setError(
        err.response?.status === 409
          ? "Cannot delete this faculty because associated leave records exist."
          : "Unable to delete faculty."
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
            Faculty Management
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage registered faculty members and academic information.
          </p>
        </div>

        <Link
          to="/faculty/add"
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus size={18} />
          Add Faculty
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Faculty on this page", facultyList.length],
          ["Qualifications on this page", qualifications.length],
          ["Departments on this page", departments.length],
        ].map(([title, value]) => (
          <div
            key={title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"
          >
            <Users className="mb-3 text-indigo-600" />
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
            aria-label="Filter education"
            value={education}
            onChange={(e) => setEducation(e.target.value)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
          >
            <option value="">All Qualifications</option>
            {qualifications.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <select
            aria-label="Filter department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm"
          >
            <option value="">All Departments</option>
            {departments.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <button
            onClick={loadFacultyList}
            disabled={loading}
            aria-label="Refresh facultyList"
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
                  "Employee ID",
                  "Faculty Name",
                  "Education",
                  "Department",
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
                    Loading faculty...
                  </td>
                </tr>
              ) : filteredFaculty.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-500">
                    {error ? "Unable to display facultyList." : "No matching faculty members found."}
                  </td>
                </tr>
              ) : (
                filteredFaculty.map((faculty) => (
                  <tr key={faculty.empid} className="hover:bg-slate-50">

                    <td className="px-5 py-4 font-medium text-indigo-600">
                      {faculty.empid}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                          {faculty.name?.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <p className="font-semibold">{faculty.name}</p>
                          <p className="text-xs text-slate-500">
                            {faculty.email || "No email"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">{faculty.education}</td>
                    <td className="px-5 py-4">{faculty.department}</td>
                    <td className="px-5 py-4">{faculty.phone || "—"}</td>

                    <td className="px-5 py-4">
                      <div className="flex gap-2">

                        <Link
                          to={`/faculty/${encodeURIComponent(faculty.empid)}`}
                          title="View faculty"
                          aria-label="View faculty"
                          className="rounded-lg bg-indigo-50 p-2 text-indigo-600 hover:bg-indigo-100"
                        >
                          <Eye size={17} />
                        </Link>

                        <Link
                          to={`/faculty/${encodeURIComponent(faculty.empid)}/edit`}
                          title="Edit faculty"
                          aria-label="Edit faculty"
                          className="rounded-lg bg-amber-50 p-2 text-amber-600 hover:bg-amber-100"
                        >
                          <Pencil size={17} />
                        </Link>

                        <button
                          onClick={() => setSelectedFaculty(faculty)}
                          title="Delete faculty"
                          aria-label="Delete faculty"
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
            Showing {filteredFaculty.length} records on page {page + 1}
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
              disabled={facultyList.length < PAGE_SIZE || loading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border p-2 disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {selectedFaculty && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-5">

          <div role="dialog" aria-modal="true" aria-labelledby="delete-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">

            <div className="flex justify-between">
              <div className="rounded-xl bg-red-50 p-3 text-red-600">
                <Trash2 size={25} />
              </div>

              <button
                disabled={deleting}
                onClick={() => setSelectedFaculty(null)}
                aria-label="Close dialog"
              >
                <X size={22} />
              </button>
            </div>

            <h2 id="delete-title" className="mt-5 text-xl font-bold">
              Delete Faculty?
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Are you sure you want to permanently delete{" "}
              <strong>{selectedFaculty.name}</strong>?
              This action cannot be undone. Faculty with associated
              records cannot be deleted.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                disabled={deleting}
                onClick={() => setSelectedFaculty(null)}
                className="rounded-lg border px-4 py-2.5 text-sm"
              >
                Cancel
              </button>

              <button
                disabled={deleting}
                onClick={handleDelete}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm text-white disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete Faculty"}
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}


