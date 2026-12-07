
import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, GraduationCap } from "lucide-react";
import ThemeToggle from "../../components/ui/ThemeToggle";
import { LoaderCircle } from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const { error } =
        await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo:
              `${window.location.origin}/reset-password`,
          }
        );

      if (error) throw error;

      setSuccess(
        "If an account exists for this email, you will receive a password reset link."
      );
    } catch {
      setError(
        "Unable to send reset instructions. Please try again later."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] text-[var(--app-text)] p-4 sm:p-6">

      <div className="app-surface w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-card">

        <div className="mb-4 flex justify-end"><ThemeToggle /></div>
        <div className="mb-6 inline-flex rounded-2xl bg-indigo-600 p-4 text-white">
          <GraduationCap size={32} />
        </div>

        <h1 className="text-3xl font-bold text-[var(--app-text)]">
          Forgot Password?
        </h1>

        <p className="mb-6 mt-3 text-sm text-[var(--app-secondary)]">
          Enter your registered email address to receive
          password reset instructions.
        </p>

        {error && (
          <div role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div role="status" className="mb-5 rounded-xl bg-green-50 p-4 text-sm text-green-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-medium">
              Email Address
            </label>

            <div className="relative">

              <Mail
                size={18}
                className="absolute left-4 top-3.5 text-[var(--app-secondary)]"
              />

              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                disabled={loading}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="auth-input w-full rounded-xl border border-[var(--app-border)] py-3 pl-12 pr-4 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              />

            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? <><LoaderCircle size={18} className="motion-safe:animate-spin" /> Sending...</> : "Send Reset Link"}
          </button>

        </form>

        <Link
          to="/login"
          className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-300"
        >
          <ArrowLeft size={17} />
          Back to Login
        </Link>

      </div>
    </div>
  );
}
