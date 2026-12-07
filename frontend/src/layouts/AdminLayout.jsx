import { Suspense, useState } from "react";
import PageSkeleton from "../components/ui/PageSkeleton";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  CalendarDays,
  CalendarCheck,
  ClipboardList,
  Wallet,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  School,
} from "lucide-react";
import ThemeToggle from "../components/ui/ThemeToggle";
import { motion } from "framer-motion";
import { supabase } from "../lib/supabase";

const navigation = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Registrations", path: "/registrations", icon: Users },
  { name: "Students", path: "/students", icon: GraduationCap },
  { name: "Faculty", path: "/faculty", icon: Users },
  { name: "Student Leave", path: "/student-leave", icon: CalendarDays },
  { name: "Faculty Leave", path: "/faculty-leave", icon: CalendarCheck },
  { name: "Examinations", path: "/examinations", icon: ClipboardList },
  { name: "Fee Management", path: "/fees", icon: Wallet },
  { name: "Settings", path: "/settings", icon: Settings },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const activeName = navigation.find(n => location.pathname === n.path || location.pathname.startsWith(n.path + "/"))?.name || "Workspace";

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setLogoutError("Unable to sign out. Please try again.");
      return;
    }

    navigate("/login", { replace: true });
  };

  return (
    <div className="admin-workspace min-h-screen bg-[var(--app-bg)] text-[var(--app-text)]">

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col ${collapsed ? "lg:w-20" : "lg:w-64"}
        bg-[#24213f] text-white transition-transform duration-300
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-6">
          <div className="rounded-xl bg-indigo-600 p-2.5">
            <School size={24} />
          </div>

          <div className={collapsed ? "lg:hidden" : ""}>
            <h1 className="text-xl font-bold">UniManage</h1>
            <p className="text-xs text-slate-400">University Portal</p>
          </div>

          <button
            className="ml-auto lg:hidden"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-6">
          <p className={`mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-indigo-200 ${collapsed ? "lg:hidden" : ""}`}>
            Workspace
          </p>

          <nav className="space-y-1.5">
            {navigation.map(({ name, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                title={name}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-3
                  text-sm font-medium transition-colors
                  ${isActive
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:bg-white/10 hover:text-white"}`
                }
              >
                <Icon size={19} />
                <span className={collapsed ? "lg:hidden" : ""}>{name}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-white/10 p-4">
          <div className={`mb-4 flex items-center gap-3 px-2 ${collapsed ? "lg:hidden" : ""}`}>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 font-bold">
              A
            </div>

            <div>
              <p className="text-sm font-semibold">Administrator</p>
              <p className="text-xs text-slate-400">Admin account</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400 hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut size={18} />
            <span className={collapsed ? "lg:hidden" : ""}>Sign out</span>
          </button>

          {logoutError && (
            <p className="mt-2 text-xs text-red-400">{logoutError}</p>
          )}
        </div>
      </aside>

      <div className={`min-w-0 transition-[margin] duration-300 ${collapsed ? "lg:ml-20" : "lg:ml-64"}`}>

        <header className="sticky top-0 z-30 flex h-20 items-center justify-between glass-panel px-4 md:px-8">

          <div className="flex items-center gap-4">
            <button
              className="lg:hidden"
              aria-label="Open sidebar"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={24} />
            </button>

            <button className="hidden rounded-xl p-2 hover:bg-[var(--app-muted)] lg:block" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed(v => !v)}><Menu size={22}/></button>
            <div>
              <h2 className="font-semibold text-[var(--app-text)]">
                {activeName}
              </h2>
              <p className="hidden text-xs text-slate-500 sm:block">
                University Management System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2"><ThemeToggle/><div className="relative">
            <button
              onClick={() => setProfileOpen(!profileOpen)}
              aria-expanded={profileOpen}
              className="flex items-center gap-3 rounded-lg p-2 hover:bg-[var(--app-muted)]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                A
              </div>

              <div className="hidden text-left sm:block">
                <p className="text-sm font-semibold">Admin</p>
                <p className="text-xs text-slate-500">Administrator</p>
              </div>

              <ChevronDown size={16} className="text-slate-500" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl app-surface p-2 shadow-lg">
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    navigate("/settings");
                  }}
                  className="flex w-full items-center gap-2 rounded-lg p-3 text-sm hover:bg-[var(--app-muted)]"
                >
                  <Settings size={16} />
                  Settings
                </button>

                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-lg p-3 text-sm text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/10"
                >
                  <LogOut size={16} />
                  Sign out
                </button>
              </div>
            )}
          </div>
          </div>
        </header>

        <motion.main key={location.pathname} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} className="admin-content min-w-0 p-4 md:p-8">
          <Suspense fallback={<PageSkeleton />}><Outlet /></Suspense>
        </motion.main>

        <footer className="px-8 py-5 text-center text-xs text-slate-400">
          Â© {new Date().getFullYear()} UniManage. University Management System.
        </footer>
      </div>
    </div>
  );
}
