import { useFormDraft, clearDraft } from "../../hooks/useFormDraft";
import { useCallback, useEffect, useState } from "react";

import {
  CalendarDays,
  CalendarCheck,
  Clock,
  Plus,
  Search,
  Trash2,
  X,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  getLeaves,
  createLeave,
  deleteLeave,
} from "../../services/leaveService";

import { reviewLeave } from "../../services/portalService";

const PAGE_SIZE = 20;

const initialForm = {
  personId: "",
  leaveDate: "",
  duration: "Full Day",
};

export default function LeaveManagement({ type }) {
  const isStudent = type === "student";
  const title = isStudent ? "Student" : "Faculty";
  const idLabel = isStudent ? "Roll Number" : "Employee ID";

  const [leaves, setLeaves] = useState([]);
  const draftKey = "admin-leave:" + type;
  const [form, setForm, resetForm] = useFormDraft(draftKey, initialForm);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [duration, setDuration] = useState("");
  const [status, setStatus] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getPersonId = (leave) =>
    isStudent ? leave.rollno : leave.empid;

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getLeaves(type, page, PAGE_SIZE);
      setLeaves(data);
    } catch {
      setError("Unable to load leave records.");
    } finally {
      setLoading(false);
    }
  }, [type, page]);

  useEffect(() => {
    const timer = setTimeout(() => { void loadLeaves(); }, 0);
    return () => clearTimeout(timer);
  }, [loadLeaves]);

  const filteredLeaves = leaves.filter((leave) => {
    const id = getPersonId(leave) || "";

    return (
      id.toLowerCase().includes(search.trim().toLowerCase()) &&
      (!duration || leave.duration === duration) &&
      (!status || leave.status === status)
    );
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await createLeave(type, {
        ...form,
        personId: form.personId.trim(),
      });

      setShowForm(false);
      clearDraft(draftKey); resetForm(initialForm);
      setSuccess("Leave registered successfully.");

      if (page !== 0) {
        setPage(0);
      } else {
        await loadLeaves();
      }
    } catch (err) {
      setError(
        err.response?.status === 409
          ? `Invalid ${idLabel.toLowerCase()} or database conflict.`
          : "Unable to register leave. Check the entered details."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedLeave) return;

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      await deleteLeave(type, selectedLeave.id);

      setSelectedLeave(null);
      setSuccess("Leave record deleted successfully.");

      if (leaves.length === 1 && page > 0) {
        setPage((p) => p - 1);
      } else {
        await loadLeaves();
      }
    } catch {
      setSelectedLeave(null);
      setError("Unable to delete leave record.");
    } finally {
      setDeleting(false);
    }
  };

  const handleReview = async (leave, nextStatus) => {
    if (reviewing || !window.confirm(`${nextStatus === "approved" ? "Approve" : "Reject"} leave #${leave.id}?`)) return;
    setReviewing(true);
    setError("");
    setSuccess("");
    try {
      await reviewLeave(type, leave.id, nextStatus);
      setSuccess(`Leave ${nextStatus} successfully.`);
      await loadLeaves();
    } catch {
      setError("Unable to review leave. Refresh to check its current status.");
    } finally {
      setReviewing(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold ">
            {title} Leave Management
          </h1>

          <p className="mt-2 text-sm app-secondary">
            Register and manage {title.toLowerCase()} leave records.
          </p>
        </div>

        <button
          onClick={() => {
            // Keep unfinished draft when reopening.
            setError("");
            setSuccess("");
            setShowForm(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus size={18} />
          Register Leave
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {[
          {
            label: "Leaves on this page",
            value: leaves.length,
            icon: CalendarDays,
            color: "text-blue-600 bg-blue-50",
          },
          ...["pending", "approved", "rejected"].map((status) => ({
            label: `${status[0].toUpperCase()}${status.slice(1)} on this page`,
            value: leaves.filter((leave) => leave.status === status).length,
            icon: status === "pending" ? Clock : CalendarCheck,
            color: status === "pending" ? "text-amber-600 bg-amber-50" : status === "approved" ? "text-green-600 bg-green-50" : "text-red-600 bg-red-50",
          })),
        ].map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl border border-[var(--app-border)] app-surface p-5 shadow-sm"
          >
            <div className={`mb-4 inline-flex rounded-xl p-3 ${color}`}>
              <Icon size={22} />
            </div>

            <p className="text-sm app-secondary">{label}</p>
            <p className="mt-2 text-3xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      {error && !showForm && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="rounded-2xl border border-[var(--app-border)] app-surface shadow-sm">

        <div className="flex flex-wrap gap-3 border-b border-[var(--app-border)] p-5">

          <div className="relative min-w-48 flex-1">
            <Search
              size={18}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              aria-label={`Search ${idLabel} on current page`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search current page by ${idLabel}...`}
              className="w-full rounded-xl border border-[var(--app-border)] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            aria-label="Filter leave duration"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="rounded-xl border border-[var(--app-border)] px-4 py-2 text-sm"
          >
            <option value="">All Durations</option>
            <option value="Full Day">Full Day</option>
            <option value="Half Day">Half Day</option>
          </select>

          <select aria-label="Filter status on current page" value={status} onChange={(e) => setStatus(e.target.value)} className="app-surface rounded-xl px-4 py-2 text-sm">
            <option value="">All statuses (current page)</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <button
            onClick={loadLeaves}
            disabled={loading}
            aria-label="Refresh leave records"
            className="rounded-xl border border-[var(--app-border)] p-3 hover:bg-[var(--app-muted)]"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>

        <div className="overflow-x-auto">

          <table className="w-full whitespace-nowrap text-left text-sm">

            <thead className="app-muted app-secondary">
              <tr>
                {[
                  "Leave ID",
                  idLabel,
                  "Leave Date",
                  "Duration",
                  "Reason",
                  "Status",
                  "Actions",
                ].map((heading) => (
                  <th key={heading} className="px-5 py-4 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-[var(--app-border)]">

              {loading ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center app-secondary">
                    Loading leave records...
                  </td>
                </tr>
              ) : filteredLeaves.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center app-secondary">
                    {error ? "Unable to display records." : "No leave records found."}
                  </td>
                </tr>
              ) : (
                filteredLeaves.map((leave) => (
                  <tr key={leave.id} className="hover:bg-[var(--app-muted)]">

                    <td className="px-5 py-4 app-secondary">
                      #{leave.id}
                    </td>

                    <td className="px-5 py-4 font-semibold text-blue-600">
                      {getPersonId(leave) || "—"}
                    </td>

                    <td className="px-5 py-4">
                      {leave.leave_date || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          leave.duration === "Full Day"
                            ? "bg-green-50 text-green-700"
                            : leave.duration === "Half Day"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-slate-100 app-secondary"
                        }`}
                      >
                        {leave.duration || "Not specified"}
                      </span>
                    </td>

                    <td className="px-5 py-4 whitespace-normal min-w-40 max-w-xs break-words">{leave.reason || "Not provided"}</td>
                    <td className="px-5 py-4 capitalize">{leave.status || "Unknown"}</td>
                    <td className="px-5 py-4">
                      {leave.status === "pending" && (
                        <span className="inline-flex gap-2 mr-2">
                          <button disabled={reviewing || loading} onClick={() => handleReview(leave, "approved")} className="rounded-lg bg-emerald-600 px-3 py-2 text-white disabled:opacity-50">Approve</button>
                          <button disabled={reviewing || loading} onClick={() => handleReview(leave, "rejected")} className="rounded-lg bg-red-600 px-3 py-2 text-white disabled:opacity-50">Reject</button>
                        </span>
                      )}
                      <button
                        disabled={reviewing || loading}
                        onClick={() => setSelectedLeave(leave)}
                        aria-label="Delete leave record"
                        title="Delete leave"
                        className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100"
                      >
                        <Trash2 size={17} />
                      </button>
                    </td>

                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--app-border)] p-5">

          <p className="text-sm app-secondary">
            Showing {filteredLeaves.length} records
          </p>

          <div className="flex items-center gap-3">

            <button
              disabled={page === 0 || loading}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Previous page"
              className="rounded-lg border p-2 disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <span className="text-sm">{page + 1}</span>

            <button
              disabled={leaves.length < PAGE_SIZE || loading}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
              className="rounded-lg border p-2 disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>

          </div>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-5">

          <div role="dialog" aria-modal="true" aria-labelledby="leave-form-title" className="w-full max-w-lg rounded-2xl app-surface p-6 shadow-xl">

            <div className="mb-6 flex items-center justify-between">
              <h2 id="leave-form-title" className="text-xl font-bold">
                Register {title} Leave
              </h2>

              <button
                disabled={saving}
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X size={22} />
              </button>
            </div>

            {error && (
              <div role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

              <div>
                <label htmlFor="personId" className="mb-2 block text-sm font-medium">
                  {idLabel}
                </label>

                <input
                  id="personId"
                  required
                  maxLength={50}
                  value={form.personId}
                  onChange={(e) =>
                    setForm({ ...form, personId: e.target.value })
                  }
                  placeholder={`Enter ${idLabel}`}
                  className="w-full rounded-xl border border-[var(--app-border)] px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label htmlFor="leaveDate" className="mb-2 block text-sm font-medium">
                  Leave Date
                </label>

                <input
                  id="leaveDate"
                  required
                  type="date"
                  value={form.leaveDate}
                  onChange={(e) =>
                    setForm({ ...form, leaveDate: e.target.value })
                  }
                  className="w-full rounded-xl border border-[var(--app-border)] px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label htmlFor="leaveDuration" className="mb-2 block text-sm font-medium">
                  Duration
                </label>

                <select
                  id="leaveDuration"
                  value={form.duration}
                  onChange={(e) =>
                    setForm({ ...form, duration: e.target.value })
                  }
                  className="w-full rounded-xl border border-[var(--app-border)] px-4 py-3 text-sm"
                >
                  <option value="Full Day">Full Day</option>
                  <option value="Half Day">Half Day</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3">

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border px-5 py-3 text-sm"
                >
                  Cancel (keep draft)
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Register Leave"}
                </button>

              </div>
            </form>
          </div>
        </div>
      )}

      {selectedLeave && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-5">

          <div role="dialog" aria-modal="true" aria-labelledby="delete-leave-title" className="w-full max-w-md rounded-2xl app-surface p-6 shadow-xl">

            <Trash2 className="mb-4 text-red-600" size={30} />

            <h2 id="delete-leave-title" className="text-xl font-bold">
              Delete Leave Record?
            </h2>

            <p className="mt-3 text-sm app-secondary">
              Permanently delete leave record #{selectedLeave.id}?
              This action cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">

              <button
                disabled={deleting}
                onClick={() => setSelectedLeave(null)}
                className="rounded-xl border px-5 py-3 text-sm"
              >
                Cancel
              </button>

              <button
                disabled={deleting}
                onClick={handleDelete}
                className="rounded-xl bg-red-600 px-5 py-3 text-sm text-white disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete Leave"}
              </button>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
