import { useFormDraft, clearDraft } from "../../hooks/useFormDraft";

import { useEffect, useState } from "react";

import {
  Wallet,
  Receipt,
  Search,
  GraduationCap,
  IndianRupee,
  BookOpen,
  Printer,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import {
  getFeeStructures,
  getPayments,
  recordPayment,
} from "../../services/feeService";

import { getStudent } from "../../services/studentService";

const PAGE_SIZE = 20;

const inputClass =
  "w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

const money = (value) =>
  value == null
    ? "Not configured"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
      }).format(Number(value));

const formatDate = (value) =>
  value ? new Date(value).toLocaleString("en-IN") : "Not available";

export default function FeeManagement() {

  const [tab, setTab] = useState("collect");
  const [structures, setStructures] = useState([]);
  const [payments, setPayments] = useState([]);

  const [rollno, setRollno, resetRollno] = useFormDraft("fee-rollno", "");
  const [student, setStudent] = useState(null);
  const [semester, setSemester, resetSemester] = useFormDraft("fee-semester", 1);

  const [historySearch, setHistorySearch] = useState("");
  const [historyFilter, setHistoryFilter] = useState("");
  const [page, setPage] = useState(0);

  const [loading, setLoading] = useState(false);
  const [structureLoading, setStructureLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);

  const [confirmed, setConfirmed] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const [error, setError] = useState("");
  const [structureError, setStructureError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {

    getFeeStructures()
      .then(setStructures)
      .catch(() =>
        setStructureError("Unable to load fee structures.")
      )
      .finally(() => setStructureLoading(false));

  }, []);

  useEffect(() => {

    if (tab !== "history") return;

    let active = true;

    const timer = setTimeout(() => {
    setLoading(true);
    setError("");
    setPayments([]);

    getPayments(page, PAGE_SIZE, historyFilter)
      .then((data) => {
        if (active) setPayments(data);
      })
      .catch(() => {
        if (active) setError("Unable to load payment history.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };

  }, [tab, page, historyFilter]);

  const selectedStructure = structures.find(
    (item) => item.course === student?.course
  );

  const amount =
    selectedStructure?.[`semester${semester}`] ?? null;

  const validAmount =
    amount !== null &&
    Number.isFinite(Number(amount)) &&
    Number(amount) >= 0;

  const totalOnPage = payments.reduce(
    (sum, payment) => sum + Number(payment.total || 0),
    0
  );

  const switchTab = (value) => {
    setTab(value);
    setError("");
    setSuccess("");
    setConfirmed(false);
  };

  const searchStudent = async (e) => {

    e.preventDefault();

    setSearching(true);
    setError("");
    setSuccess("");
    setStudent(null);
    setConfirmed(false);

    try {

      const data = await getStudent(rollno.trim());
      setStudent(data);

    } catch (err) {

      setError(
        err.response?.status === 404
          ? "Student not found. Check the roll number."
          : "Unable to retrieve student information."
      );

    } finally {
      setSearching(false);
    }
  };

  const handlePayment = async () => {

    if (!student || !validAmount || !confirmed) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {

      await recordPayment({
        rollno: student.rollno,
        semester: Number(semester),
      });

      setSuccess("Fee payment recorded successfully.");
      setConfirmed(false);
      setStudent(null);
      clearDraft("fee-rollno"); clearDraft("fee-semester"); resetRollno(""); resetSemester(1);

    } catch (err) {

      setError(
        err.response?.status === 409
          ? "Payment already exists for this semester, or a database conflict occurred."
          : err.response?.status === 400
          ? "Invalid fee information or payment already recorded."
          : "Unable to confirm payment registration. Check payment history before retrying."
      );

    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #fee-receipt, #fee-receipt * {
            visibility: visible !important;
          }
          #fee-receipt {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: white !important;
          }
          .receipt-actions {
            display: none !important;
          }
        }
      `}</style>

      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          Fee Management
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Manage university fee structures, semester payments
          and payment receipts.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2">

        {[
          ["collect", "Collect Fees", Wallet],
          ["structures", "Fee Structures", BookOpen],
          ["history", "Payment History", Receipt],
        ].map(([value, label, Icon]) => (

          <button
            key={value}
            disabled={saving || searching}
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

      {structureError && tab !== "history" && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {structureError}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {tab === "collect" && (

        <div className="space-y-6">

          <form
            onSubmit={searchStudent}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft"
          >

            <h2 className="mb-5 flex items-center gap-2 text-lg font-bold">
              <GraduationCap className="text-indigo-600" />
              Find Student
            </h2>

            <div className="flex flex-wrap gap-3">

              <input
                required
                maxLength={50}
                disabled={searching || saving}
                aria-label="Student roll number"
                value={rollno}
                onChange={(e) => {
                  setRollno(e.target.value);
                  setStudent(null);
                  setConfirmed(false);
                }}
                placeholder="Enter student roll number"
                className={`${inputClass} min-w-48 flex-1`}
              />

              <button
                type="submit"
                disabled={searching || saving}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                <Search size={18} />
                {searching ? "Searching..." : "Find Student"}
              </button>

            </div>
          </form>

          {student && (

            <>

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

              <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">

                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <Wallet className="text-indigo-600" />
                  Semester Fee Details
                </h2>

                <div className="grid gap-5 md:grid-cols-2">

                  <div>

                    <label htmlFor="fee-semester" className="mb-2 block text-sm font-medium">
                      Select Semester
                    </label>

                    <select
                      id="fee-semester"
                      disabled={saving}
                      value={semester}
                      onChange={(e) => {
                        setSemester(Number(e.target.value));
                        setConfirmed(false);
                      }}
                      className={inputClass}
                    >

                      {Array.from(
                        { length: 8 },
                        (_, i) => i + 1
                      ).map((item) => (

                        <option key={item} value={item}>
                          Semester {item}
                        </option>

                      ))}

                    </select>
                  </div>

                  <div>

                    <p className="mb-2 text-sm font-medium">
                      Official Semester Fee
                    </p>

                    <div className="rounded-xl bg-indigo-50 px-4 py-3 font-bold text-indigo-800">
                      {structureLoading
                        ? "Loading..."
                        : money(amount)}
                    </div>

                  </div>

                </div>

                {!structureLoading && !validAmount && (

                  <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
                    A valid fee amount is not configured for
                    this course and semester.
                  </div>

                )}

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">

                  <IndianRupee
                    size={28}
                    className="mb-3 text-indigo-600"
                  />

                  <p className="text-sm text-slate-500">
                    Semester Fee Amount
                  </p>

                  <p className="mt-2 text-3xl font-bold">
                    {money(amount)}
                  </p>

                </div>

                <label className="flex items-start gap-3 rounded-xl border p-4 text-sm text-slate-700">

                  <input
                    type="checkbox"
                    checked={confirmed}
                    disabled={!validAmount || saving}
                    onChange={(e) =>
                      setConfirmed(e.target.checked)
                    }
                    className="mt-1 h-4 w-4"
                  />

                  I confirm that the semester fee has actually
                  been received from this student.

                </label>

                <div className="flex justify-end">

                  <button
                    onClick={handlePayment}
                    disabled={
                      saving ||
                      structureLoading ||
                      !validAmount ||
                      !confirmed
                    }
                    className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white disabled:opacity-50"
                  >

                    <Receipt size={18} />

                    {saving
                      ? "Recording Payment..."
                      : "Record Fee Payment"}

                  </button>

                </div>

              </section>

            </>

          )}

        </div>

      )}

      {tab === "structures" && (

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">

          <div className="border-b p-6">

            <h2 className="text-lg font-bold">
              Course-wise Fee Structures
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Official semester fees configured in the university database.
            </p>

          </div>

          <div className="overflow-x-auto">

            <table className="w-full whitespace-nowrap text-left text-sm">

              <thead className="bg-slate-50 text-slate-600">

                <tr>

                  <th className="p-4">Course</th>

                  {Array.from(
                    { length: 8 },
                    (_, i) => i + 1
                  ).map((item) => (

                    <th key={item} className="p-4">
                      Sem {item}
                    </th>

                  ))}

                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {structureLoading ? (

                  <tr>
                    <td colSpan={9} className="p-12 text-center text-slate-500">
                      Loading fee structures...
                    </td>
                  </tr>

                ) : structures.length === 0 ? (

                  <tr>
                    <td colSpan={9} className="p-12 text-center text-slate-500">
                      {structureError
                        ? "Unable to display fee structures."
                        : "No fee structures configured."}
                    </td>
                  </tr>

                ) : (

                  structures.map((item) => (

                    <tr key={item.course} className="hover:bg-slate-50">

                      <td className="p-4 font-semibold text-indigo-600">
                        {item.course}
                      </td>

                      {Array.from(
                        { length: 8 },
                        (_, i) => i + 1
                      ).map((sem) => (

                        <td key={sem} className="p-4">
                          {money(item[`semester${sem}`])}
                        </td>

                      ))}

                    </tr>

                  ))

                )}

              </tbody>

            </table>

          </div>

        </section>

      )}

      {tab === "history" && (

        <div className="space-y-6">

          <div className="grid gap-4 sm:grid-cols-2">

            <div className="rounded-2xl border bg-white p-6 shadow-soft">

              <Receipt className="mb-4 text-indigo-600" />

              <p className="text-sm text-slate-500">
                Payments on this page
              </p>

              <p className="mt-2 text-3xl font-bold">
                {payments.length}
              </p>

            </div>

            <div className="rounded-2xl border bg-white p-6 shadow-soft">

              <IndianRupee className="mb-4 text-green-600" />

              <p className="text-sm text-slate-500">
                Amount collected on this page
              </p>

              <p className="mt-2 text-3xl font-bold">
                {money(totalOnPage)}
              </p>

            </div>

          </div>

          <section className="rounded-2xl border border-slate-200 bg-white shadow-soft">

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPage(0);
                setHistoryFilter(historySearch.trim());
              }}
              className="flex flex-wrap gap-3 border-b p-5"
            >

              <input
                value={historySearch}
                maxLength={50}
                aria-label="Search payments by roll number"
                onChange={(e) =>
                  setHistorySearch(e.target.value)
                }
                placeholder="Search payments by roll number..."
                className={`${inputClass} min-w-48 flex-1`}
              />

              <button
                type="submit"
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white"
              >
                <Search size={18} />
                Search
              </button>

              <button
                type="button"
                onClick={() => {
                  setHistorySearch("");
                  setHistoryFilter("");
                  setPage(0);
                }}
                className="rounded-xl border px-5 py-3 text-sm"
              >
                Clear
              </button>

            </form>

            <div className="overflow-x-auto">

              <table className="w-full whitespace-nowrap text-left text-sm">

                <thead className="bg-slate-50 text-slate-600">

                  <tr>

                    {[
                      "Payment ID",
                      "Roll Number",
                      "Course",
                      "Semester",
                      "Amount",
                      "Paid Date",
                      "Receipt",
                    ].map((heading) => (

                      <th key={heading} className="p-4">
                        {heading}
                      </th>

                    ))}

                  </tr>

                </thead>

                <tbody className="divide-y divide-slate-100">

                  {loading ? (

                    <tr>
                      <td colSpan={7} className="p-12 text-center text-slate-500">
                        Loading payments...
                      </td>
                    </tr>

                  ) : payments.length === 0 ? (

                    <tr>
                      <td colSpan={7} className="p-12 text-center text-slate-500">
                        {error
                          ? "Unable to display payments."
                          : "No payment records found."}
                      </td>
                    </tr>

                  ) : (

                    payments.map((payment) => (

                      <tr key={payment.id} className="hover:bg-slate-50">

                        <td className="p-4 text-slate-500">
                          #{payment.id}
                        </td>

                        <td className="p-4 font-semibold text-indigo-600">
                          {payment.rollno || "—"}
                        </td>

                        <td className="p-4">
                          {payment.course || "—"}
                        </td>

                        <td className="p-4">
                          {payment.semester || "—"}
                        </td>

                        <td className="p-4 font-semibold text-green-700">
                          {money(payment.total)}
                        </td>

                        <td className="p-4">
                          {formatDate(payment.paid_at)}
                        </td>

                        <td className="p-4">

                          <button
                            onClick={() => setReceipt(payment)}
                            aria-label="View payment receipt"
                            className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-indigo-700"
                          >

                            <Receipt size={17} />
                            View

                          </button>

                        </td>

                      </tr>

                    ))

                  )}

                </tbody>

              </table>

            </div>

            <div className="flex items-center justify-between border-t p-5">

              <p className="text-sm text-slate-500">
                Showing {payments.length} records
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

                <span className="text-sm">
                  {page + 1}
                </span>

                <button
                  disabled={
                    payments.length < PAGE_SIZE || loading
                  }
                  onClick={() => setPage((p) => p + 1)}
                  aria-label="Next page"
                  className="rounded-lg border p-2 disabled:opacity-40"
                >
                  <ChevronRight size={18} />
                </button>

              </div>

            </div>

          </section>

        </div>

      )}

      {receipt && (

        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-5">

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Fee payment receipt"
            id="fee-receipt"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-8 shadow-xl"
          >

            <div className="receipt-actions flex justify-end">

              <button
                onClick={() => setReceipt(null)}
                aria-label="Close receipt"
              >
                <X size={22} />
              </button>

            </div>

            <div className="border-b pb-6 text-center">

              <GraduationCap
                size={42}
                className="mx-auto text-indigo-600"
              />

              <h1 className="mt-3 text-3xl font-bold">
                UniManage
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                University Management System
              </p>

              <h2 className="mt-5 text-xl font-bold">
                Fee Payment Receipt
              </h2>

            </div>

            <div className="space-y-4 py-6">

              {[
                ["Receipt Number", `FEE-${receipt.id}`],
                ["Roll Number", receipt.rollno],
                ["Course", receipt.course],
                ["Branch", receipt.branch],
                ["Semester", receipt.semester],
                ["Payment Date", formatDate(receipt.paid_at)],
              ].map(([label, value]) => (

                <div
                  key={label}
                  className="flex justify-between gap-4 text-sm"
                >

                  <span className="text-slate-500">
                    {label}
                  </span>

                  <span className="text-right font-semibold">
                    {value || "—"}
                  </span>

                </div>

              ))}

            </div>

            <div className="rounded-xl bg-slate-100 p-5 text-center">

              <p className="text-sm text-slate-500">
                Amount Received
              </p>

              <p className="mt-2 text-3xl font-bold">
                {money(receipt.total)}
              </p>

            </div>

            <p className="mt-6 text-center text-xs text-slate-500">
              Computer-generated receipt of the recorded fee payment.
            </p>

            <div className="receipt-actions mt-6 flex justify-end gap-3">

              <button
                onClick={() => setReceipt(null)}
                className="rounded-xl border px-5 py-3 text-sm"
              >
                Close
              </button>

              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white"
              >

                <Printer size={18} />
                Print Receipt

              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}
