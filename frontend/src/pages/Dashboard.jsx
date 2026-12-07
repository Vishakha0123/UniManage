
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  GraduationCap,
  Users,
  CalendarDays,
  Wallet,
  ClipboardList,
  Receipt,
  UserPlus,
  ArrowUpRight,
  RefreshCw,
  AlertCircle,
  CalendarCheck,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { getDashboardStats } from "../services/dashboardService";

const formatNumber = (value) =>
  new Intl.NumberFormat("en-IN").format(value);

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

function StatCard({ title, value, icon: Icon, color, description }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft transition hover:-translate-y-1 hover:shadow-card">
      <div className="mb-5 flex items-center justify-between">
        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={23} />
        </div>
        <ArrowUpRight size={18} className="text-slate-300" />
      </div>

      <p className="text-sm font-medium text-slate-500">{title}</p>
      <h3 className="mt-2 break-words text-2xl font-bold text-slate-900">
        {value}
      </h3>
      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch (err) {
      setError(
        err.response?.status === 403
          ? "Administrator access required."
          : "Unable to load dashboard statistics. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => { void loadStats(); }, 0);
    return () => clearTimeout(timer);
  }, [loadStats]);

  const date = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const cards = stats
    ? [
        {
          title: "Total Students",
          value: formatNumber(stats.totalStudents),
          icon: GraduationCap,
          color: "bg-indigo-50 text-indigo-600",
          description: "Registered students",
        },
        {
          title: "Total Faculty",
          value: formatNumber(stats.totalFaculty),
          icon: Users,
          color: "bg-emerald-50 text-emerald-600",
          description: "Registered faculty members",
        },
        {
          title: "Leave Records",
          value: formatNumber(stats.totalLeaves),
          icon: CalendarDays,
          color: "bg-amber-50 text-amber-600",
          description: "Student and faculty leaves",
        },
        {
          title: "Fees Collected",
          value: formatCurrency(stats.totalFeesCollected),
          icon: Wallet,
          color: "bg-violet-50 text-violet-600",
          description: "Total recorded fee collection",
        },
        {
          title: "Student Leaves",
          value: formatNumber(stats.studentLeaves),
          icon: CalendarCheck,
          color: "bg-cyan-50 text-cyan-600",
          description: "Student leave records",
        },
        {
          title: "Faculty Leaves",
          value: formatNumber(stats.facultyLeaves),
          icon: CalendarDays,
          color: "bg-orange-50 text-orange-600",
          description: "Faculty leave records",
        },
        {
          title: "Fee Payments",
          value: formatNumber(stats.totalFeePayments),
          icon: Receipt,
          color: "bg-pink-50 text-pink-600",
          description: "Recorded payment transactions",
        },
        {
          title: "Exam Records",
          value: formatNumber(stats.totalExamRecords),
          icon: ClipboardList,
          color: "bg-indigo-50 text-indigo-600",
          description: "Recorded examination results",
        },
      ]
    : [];

  const universityData = stats
    ? [
        { name: "Students", total: stats.totalStudents },
        { name: "Faculty", total: stats.totalFaculty },
      ]
    : [];

  const leaveData = stats
    ? [
        { name: "Students", value: stats.studentLeaves },
        { name: "Faculty", value: stats.facultyLeaves },
      ]
    : [];

  const quickActions = [
    {
      name: "Add Student",
      icon: UserPlus,
      path: "/students/add",
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      name: "Add Faculty",
      icon: Users,
      path: "/faculty/add",
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      name: "Enter Marks",
      icon: ClipboardList,
      path: "/examinations",
      color: "bg-violet-50 text-violet-600",
    },
    {
      name: "Record Fees",
      icon: Wallet,
      path: "/fees",
      color: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">

      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-indigo-600">
            {date}
          </p>
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back, Admin
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Here's what's happening at your university.
          </p>
        </div>

        <button
          onClick={loadStats}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium shadow-soft hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </section>

      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-700 to-violet-700 p-7 text-white md:p-9">
        <p className="text-sm font-medium text-indigo-200">
          UNIVERSITY ADMINISTRATION
        </p>

        <h2 className="mt-3 text-2xl font-bold md:text-3xl">
          Your campus. One connected platform.
        </h2>

        <p className="mt-3 max-w-xl text-sm leading-relaxed text-indigo-100">
          Manage students, faculty, examinations, leave records and
          university finances from a single workspace.
        </p>

        <Link
          to="/students"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-indigo-900 hover:bg-indigo-50"
        >
          Manage Students
          <ArrowUpRight size={16} />
        </Link>
      </section>

      {error && (
        <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      <section>
        <h2 className="mb-4 text-lg font-bold">University Overview</h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {loading
            ? Array.from({ length: 8 }, (_, index) => (
                <div
                  key={index}
                  className="h-44 skeleton-shimmer rounded-2xl border border-slate-200"
                />
              ))
            : !error && cards.map((card) => (
                <StatCard key={card.title} {...card} />
              ))}
        </div>
      </section>

      {!loading && !error && stats && (
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">

          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
            <h2 className="text-lg font-bold">University Population</h2>
            <p className="mt-1 text-sm text-slate-500">
              Registered students and faculty
            </p>

            <div className="mt-6 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={universityData}>
                  <CartesianGrid stroke="var(--app-border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{fill:"var(--app-secondary)"}} />
                  <YAxis allowDecimals={false} tick={{fill:"var(--app-secondary)"}} />
                  <Tooltip contentStyle={{ background: "var(--app-surface)", borderColor: "var(--app-border)", color: "var(--app-text)", borderRadius: 12 }} itemStyle={{color:"var(--app-text)"}} />
                  <Bar dataKey="total" name="Total" radius={[8, 8, 0, 0]} barSize={55}>
                    <Cell fill="#818cf8" />
                    <Cell fill="#34d399" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
            <h2 className="text-lg font-bold">Leave Distribution</h2>
            <p className="mt-1 text-sm text-slate-500">
              Student and faculty leave records
            </p>

            {stats.totalLeaves > 0 ? (
              <div className="mt-6 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={leaveData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      <Cell fill="#818cf8" />
                      <Cell fill="#fbbf24" />
                    </Pie>
                    <Tooltip contentStyle={{ background: "var(--app-surface)", borderColor: "var(--app-border)", color: "var(--app-text)", borderRadius: 12 }} itemStyle={{color:"var(--app-text)"}} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-56 flex-col items-center justify-center text-slate-400">
                <CalendarDays size={42} className="mb-3" />
                <p className="text-sm">No leave records yet</p>
              </div>
            )}

            <div className="flex justify-center gap-6 text-sm text-slate-600">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-indigo-600" />
                Students
              </span>
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-amber-500" />
                Faculty
              </span>
            </div>
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
        <h2 className="text-lg font-bold">Quick Actions</h2>
        <p className="mt-1 text-sm text-slate-500">
          Frequently used administrative tasks
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map(({ name, icon: Icon, path, color }) => (
            <Link
              key={name}
              to={path}
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-slate-50"
            >
              <div className={`rounded-lg p-3 ${color}`}>
                <Icon size={20} />
              </div>
              <span className="text-sm font-semibold">{name}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
