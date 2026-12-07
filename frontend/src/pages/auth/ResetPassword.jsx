import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LockKeyhole, Eye, EyeOff } from "lucide-react";
import ThemeToggle from "../../components/ui/ThemeToggle";
import { LoaderCircle } from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [visible, setVisible] = useState(false);

  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "PASSWORD_RECOVERY" && session) {
          setReady(true);
          setChecking(false);
          setError("");
        }
      }
    );

    const timer = setTimeout(() => {
      setChecking(false);
    }, 5000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");

    if (!ready || success) {
      setError("A valid recovery session is required.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) throw error;

      setPassword("");
      setConfirmPassword("");
      setSuccess(true);

      const { error: signOutError } =
        await supabase.auth.signOut();

      if (signOutError) {
        setError(
          "Password updated, but automatic sign-out failed."
        );
      }
    } catch (err) {
      setError(err?.status === 429 ? "Too many requests. Please wait before trying again." : err.message || "Unable to reset password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] text-[var(--app-text)] p-4 sm:p-6">

      <div className="app-surface w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-card">

        <div className="mb-4 flex justify-end"><ThemeToggle /></div>
        <div className="mb-6 inline-flex rounded-2xl bg-indigo-600 p-4 text-white">
          <LockKeyhole size={30} />
        </div>

        <h1 className="text-3xl font-bold text-[var(--app-text)]">
          Reset Password
        </h1>

        <p className="mb-6 mt-3 text-sm text-[var(--app-secondary)]">
          Create a new password for your UniManage account. Use at least 8 characters.
        </p>

        {error && (
          <div role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </div>
        )}

        {success ? (
          <div className="space-y-5">

            <div role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              Your password has been updated successfully.
            </div>

            <Link
              to="/login"
              className="block rounded-xl bg-indigo-600 py-3 text-center font-semibold text-white"
            >
              Continue to Login
            </Link>

          </div>
        ) : checking ? (
          <div role="status" className="space-y-3"><p className="text-sm app-secondary">Verifying your recovery link...</p><div aria-hidden="true" className="skeleton-shimmer h-12 rounded-xl" /></div>
        ) : !ready ? (
          <div className="space-y-5">

            <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
              Your recovery link may be invalid or expired.
              Please request a new password reset link.
            </div>

            <Link
              to="/forgot-password"
              className="block text-center font-medium text-indigo-600 dark:text-indigo-300"
            >
              Request New Reset Link
            </Link>

          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label htmlFor="newPassword" className="mb-2 block text-sm font-medium">
                New Password
              </label>

              <div className="relative">

                <input
                  id="newPassword"
                  type={visible ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  disabled={loading}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="auth-input w-full rounded-xl border border-[var(--app-border)] px-4 py-3 pr-12 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                />

                <button
                  type="button"
                  aria-label={visible ? "Hide passwords" : "Show passwords"}
                  aria-pressed={visible}
                  onClick={() => setVisible(!visible)}
                  className="absolute right-4 top-3.5 text-[var(--app-secondary)]"
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>

              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium">
                Confirm Password
              </label>

              <input
                id="confirmPassword"
                type={visible ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                  disabled={loading}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="auth-input w-full rounded-xl border border-[var(--app-border)] px-4 py-3 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white disabled:opacity-50"
            >
              {loading ? <><LoaderCircle size={18} className="motion-safe:animate-spin" /> Updating...</> : "Reset Password"}
            </button>

          </form>
        )}

      </div>
    </div>
  );
}
