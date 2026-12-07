import { useFormDraft, readDraft, clearDraft } from "../../hooks/useFormDraft";

import { useEffect, useState } from "react";
import PageSkeleton from "../../components/ui/PageSkeleton";

import {
  User,
  Mail,
  ShieldCheck,
  LockKeyhole,
  Eye,
  EyeOff,
  Save,
  CalendarDays,
  Clock,
  Settings as SettingsIcon,
  CheckCircle2,
} from "lucide-react";

import {
  getProfile,
  updateProfile,
  changePassword,
} from "../../services/profileService";

const inputClass =
  "auth-input w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100 dark:disabled:opacity-70";

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN")
    : "Not available";

const initialPasswords = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export default function Settings() {
  const [profile, setProfile] = useState(null);
  const [fullName, saveName, setFullName] = useFormDraft("admin-name", "");

  const [passwords, setPasswords] =
    useState(initialPasswords);

  const [visible, setVisible] = useState({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changing, setChanging] = useState(false);

  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  useEffect(() => {
    let active = true;

    getProfile()
      .then((data) => {
        if (active) {
          setProfile(data);
          setFullName(readDraft("admin-name", data.full_name || ""));
        }
      })
      .catch(() => {
        if (active) {
          setProfileError("Unable to load account information.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [setFullName]);

  const handleProfileSave = async (e) => {
    e.preventDefault();

    setSaving(true);
    setProfileError("");
    setProfileSuccess("");

    try {
      const updated = await updateProfile(fullName);

      setProfile((previous) => ({
        ...previous,
        ...updated,
      }));

      clearDraft("admin-name"); setFullName(updated.full_name);

      setProfileSuccess(
        "Profile updated successfully."
      );
    } catch (err) {
      setProfileError(
        err.message || "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    setPasswordError("");
    setPasswordSuccess("");

    if (passwords.newPassword.length < 8) {
      setPasswordError(
        "New password must contain at least 8 characters."
      );
      return;
    }

    if (
      passwords.newPassword !== passwords.confirmPassword
    ) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (
      passwords.currentPassword === passwords.newPassword
    ) {
      setPasswordError(
        "New password must be different from the current password."
      );
      return;
    }

    setChanging(true);

    try {
      await changePassword(
        passwords.currentPassword,
        passwords.newPassword
      );

      setPasswords(initialPasswords);
      setVisible({});

      setPasswordSuccess(
        "Password changed successfully."
      );
    } catch (err) {
      setPasswordError(
        err.message || "Unable to change password."
      );
    } finally {
      setChanging(false);
    }
  };

  const displayName =
    profile?.full_name || "Administrator";

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          Account Settings
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Manage your profile, password and account security.
        </p>
      </div>

      {loading ? (
        <PageSkeleton label="Loading account information" />
      ) : !profile ? (
        <div role="alert" className="rounded-xl bg-red-50 p-5 text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {profileError}
        </div>
      ) : (
        <>

          {/* Profile Banner */}

          <section className="rounded-2xl bg-gradient-to-br from-indigo-700 to-violet-700 p-8 text-white">

            <div className="flex flex-wrap items-center gap-6">

              <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/30 bg-white/15 text-3xl font-bold">
                {initials}
              </div>

              <div>

                <h2 className="text-2xl font-bold">
                  {displayName}
                </h2>

                <p className="mt-2 text-indigo-200">
                  {profile.email}
                </p>

                <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm">

                  <ShieldCheck size={16} />

                  {profile.role === "admin"
                    ? "Administrator"
                    : profile.role}

                </span>

              </div>

            </div>

          </section>

          <div className="grid gap-6 xl:grid-cols-2">

            {/* Personal Information */}

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">

              <h2 className="mb-2 flex items-center gap-3 text-xl font-bold">

                <User className="text-indigo-600" />

                Personal Information

              </h2>

              <p className="mb-6 text-sm text-slate-500">
                Update your administrator display name.
              </p>

              {profileError && (
                <div role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
                  {profileError}
                </div>
              )}

              {profileSuccess && (
                <div role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-green-50 p-4 text-sm text-green-700 dark:bg-emerald-500/10 dark:text-emerald-300">

                  <CheckCircle2 size={18} />

                  {profileSuccess}

                </div>
              )}

              <form
                onSubmit={handleProfileSave}
                className="space-y-5"
              >

                <div>

                  <label
                    htmlFor="fullName"
                    className="mb-2 block text-sm font-medium"
                  >
                    Full Name
                  </label>

                  <input
                    id="fullName"
                    required
                    maxLength={100}
                    disabled={saving}
                    value={fullName}
                    onChange={(e) =>
                      saveName(e.target.value)
                    }
                    className={inputClass}
                  />

                </div>

                <div>

                  <label
                    htmlFor="accountEmail"
                    className="mb-2 block text-sm font-medium"
                  >
                    Email Address
                  </label>

                  <input
                    id="accountEmail"
                    type="email"
                    value={profile.email || ""}
                    disabled
                    className={inputClass}
                  />

                  <p className="mt-2 text-xs text-slate-500">
                    Your registered email address is read-only.
                  </p>

                </div>

                <div>

                  <label
                    htmlFor="accountRole"
                    className="mb-2 block text-sm font-medium"
                  >
                    Account Role
                  </label>

                  <input
                    id="accountRole"
                    value={
                      profile.role === "admin"
                        ? "Administrator"
                        : profile.role
                    }
                    disabled
                    className={inputClass}
                  />

                </div>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    !fullName.trim() ||
                    fullName.trim() === profile.full_name
                  }
                  className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >

                  <Save size={18} />

                  {saving ? "Saving..." : "Save Changes"}

                </button>

              </form>

            </section>

            {/* Password Management */}

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">

              <h2 className="mb-2 flex items-center gap-3 text-xl font-bold">

                <LockKeyhole className="text-indigo-600" />

                Change Password

              </h2>

              <p className="mb-6 text-sm text-slate-500">
                Keep your administrator account secure.
              </p>

              {passwordError && (
                <div role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
                  {passwordError}
                </div>
              )}

              {passwordSuccess && (
                <div role="status" className="mb-4 rounded-xl bg-green-50 p-4 text-sm text-green-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                  {passwordSuccess}
                </div>
              )}

              <form
                onSubmit={handlePasswordChange}
                className="space-y-5"
              >

                {[
                  ["currentPassword", "Current Password"],
                  ["newPassword", "New Password"],
                  ["confirmPassword", "Confirm New Password"],
                ].map(([field, label]) => (

                  <div key={field}>

                    <label
                      htmlFor={field}
                      className="mb-2 block text-sm font-medium"
                    >
                      {label}
                    </label>

                    <div className="relative">

                      <input
                        id={field}
                        required
                        disabled={changing}
                        type={
                          visible[field]
                            ? "text"
                            : "password"
                        }
                        autoComplete={
                          field === "currentPassword"
                            ? "current-password"
                            : "new-password"
                        }
                        value={passwords[field]}
                        onChange={(e) =>
                          setPasswords((previous) => ({
                            ...previous,
                            [field]: e.target.value,
                          }))
                        }
                        className={`${inputClass} pr-12`}
                      />

                      <button
                        type="button"
                        aria-label={
                          visible[field]
                            ? `Hide ${label}`
                            : `Show ${label}`
                        }
                        onClick={() =>
                          setVisible((previous) => ({
                            ...previous,
                            [field]: !previous[field],
                          }))
                        }
                        className="absolute right-4 top-3.5 text-slate-400 hover:text-slate-700"
                      >

                        {visible[field]
                          ? <EyeOff size={18} />
                          : <Eye size={18} />}

                      </button>

                    </div>

                  </div>

                ))}

                <div className="rounded-xl bg-indigo-50 p-4 text-sm text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">

                  Use a unique password with at least
                  8 characters. A longer password or
                  passphrase is recommended.

                </div>

                <button
                  type="submit"
                  disabled={changing}
                  className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >

                  <LockKeyhole size={18} />

                  {changing
                    ? "Updating Password..."
                    : "Update Password"}

                </button>

              </form>

            </section>

          </div>

          {/* Account Information */}

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">

            <h2 className="mb-6 flex items-center gap-3 text-xl font-bold">

              <ShieldCheck className="text-indigo-600" />

              Account Information

            </h2>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

              {[
                {
                  label: "Registered Email",
                  value: profile.email,
                  icon: Mail,
                },
                {
                  label: "Account Role",
                  value: profile.role === "admin"
                    ? "Administrator"
                    : profile.role,
                  icon: ShieldCheck,
                },
                {
                  label: "Account Created",
                  value: formatDate(profile.createdAt),
                  icon: CalendarDays,
                },
                {
                  label: "Last Sign In",
                  value: formatDate(profile.lastSignIn),
                  icon: Clock,
                },
              ].map(({ label, value, icon: Icon }) => (

                <div
                  key={label}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-5"
                >

                  <Icon
                    size={22}
                    className="mb-4 text-indigo-600"
                  />

                  <p className="text-sm text-slate-500">
                    {label}
                  </p>

                  <p className="mt-2 break-all text-sm font-semibold text-slate-900">
                    {value || "Not available"}
                  </p>

                </div>

              ))}

            </div>

          </section>

          {/* Application Information */}

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">

            <h2 className="mb-5 flex items-center gap-3 text-xl font-bold">

              <SettingsIcon className="text-indigo-600" />

              About Application

            </h2>

            <div className="divide-y divide-slate-100">

              {[
                ["Application", "UniManage"],
                ["Version", "1.0.0"],
                ["Frontend", "React.js"],
                ["Backend", "Java Spring Boot"],
                ["Database", "Supabase PostgreSQL"],
                ["Authentication", "Supabase Auth"],
              ].map(([label, value]) => (

                <div
                  key={label}
                  className="flex flex-wrap justify-between gap-3 py-4 text-sm"
                >

                  <span className="text-slate-500">
                    {label}
                  </span>

                  <span className="font-semibold">
                    {value}
                  </span>

                </div>

              ))}

            </div>

          </section>

        </>
      )}

    </div>
  );
}
