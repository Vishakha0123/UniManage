import {Link} from "react-router-dom";
import ThemeToggle from "../../components/ui/ThemeToggle";
export const field="auth-input w-full rounded-xl border border-[var(--app-border)] p-3";
export const primary="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white disabled:opacity-50";
export default function AuthShell({title,children}){return <main className="min-h-screen bg-[var(--app-bg)] p-6 text-[var(--app-text)]"><header className="flex justify-between"><Link to="/">UniManage.</Link><ThemeToggle/></header><section className="app-surface mx-auto mt-12 max-w-lg rounded-3xl p-8 shadow-soft"><h1 className="mb-6 text-3xl font-bold">{title}</h1>{children}</section></main>}
