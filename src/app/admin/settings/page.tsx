"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import AuthButtons from "@/components/auth-buttons";
import AdminSidebar from "@/components/admin-sidebar";

import {
  authClient,
  useSession,
} from "@/lib/auth-client";

// ==========================================
// INPUT STYLING
// ==========================================

const inputStyle =
  "w-full border border-white/15 bg-[#0B0B0E] px-4 py-4 text-sm text-[#F2E9DC] outline-none transition focus:border-[#C46A36] placeholder:text-[#81776F]";

// ==========================================
// ADMIN SETTINGS PAGE
// ==========================================

export default function AdminSettingsPage() {
  const router = useRouter();

  const {
    data: session,
    isPending,
    error: sessionError,
  } = useSession();

  const user = session?.user as
    | {
        id: string;
        name: string;
        email: string;
        role?: string;
        banned?: boolean;
      }
    | undefined;

  const isAdmin =
    user?.role === "admin" && !user.banned;

  const [currentPassword, setCurrentPassword] =
    useState("");

  const [newPassword, setNewPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPasswords, setShowPasswords] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  // ==========================================
  // ADMIN ACCESS CHECK
  // ==========================================

  useEffect(() => {
    if (isPending || sessionError) return;

    if (!session?.user) {
      router.replace("/admin/login");
      return;
    }

    if (!isAdmin) {
      router.replace("/");
    }
  }, [
    session,
    isPending,
    sessionError,
    isAdmin,
    router,
  ]);

  // ==========================================
  // PASSWORD REQUIREMENTS
  // ==========================================

  const passwordRequirements = [
    {
      label: "At least 8 characters",
      valid: newPassword.length >= 8,
    },
    {
      label: "One uppercase letter",
      valid: /[A-Z]/.test(newPassword),
    },
    {
      label: "One lowercase letter",
      valid: /[a-z]/.test(newPassword),
    },
    {
      label: "One number",
      valid: /\d/.test(newPassword),
    },
    {
      label: "One special character",
      valid: /[^A-Za-z0-9]/.test(newPassword),
    },
  ];

  const requirementsMet =
    passwordRequirements.filter(
      (requirement) => requirement.valid
    ).length;

  const passwordIsStrong =
    passwordRequirements.every(
      (requirement) => requirement.valid
    ) && newPassword.length <= 128;

  // ==========================================
  // CHANGE ADMINISTRATOR PASSWORD
  // ==========================================

  async function handlePasswordChange(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving || !isAdmin) return;

    setError("");
    setSuccess("");

    if (!currentPassword) {
      setError(
        "Enter your current password."
      );

      return;
    }

    if (!passwordIsStrong) {
      setError(
        "Your new password must meet all security requirements."
      );

      return;
    }

    if (newPassword === currentPassword) {
      setError(
        "Your new password must differ from your current password."
      );

      return;
    }

    if (newPassword !== confirmPassword) {
      setError(
        "The new passwords do not match."
      );

      return;
    }

    setSaving(true);

    try {
      const result =
        await authClient.changePassword({
          currentPassword,
          newPassword,
          revokeOtherSessions: true,
        });

      if (result.error) {
        setError(
          result.error.message ||
            "Unable to change your password."
        );

        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswords(false);

      setSuccess(
        "Password changed successfully. Other active sessions have been revoked."
      );

      router.refresh();

    } catch {
      setError(
        "Something went wrong. Please try again."
      );

    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // SESSION ERROR
  // ==========================================

  if (sessionError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0B0B0E] px-6 text-[#F2E9DC]">

        <div className="text-center">

          <h1 className="font-serif text-4xl">
            Unable to Verify Session
          </h1>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 bg-[#C46A36] px-6 py-3 text-white"
          >
            Try Again
          </button>

        </div>

      </main>
    );
  }

  // ==========================================
  // SESSION LOADING
  // ==========================================

  if (isPending || !isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0B0B0E] text-[#F2E9DC]">

        <div className="text-center">

          <div className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-2 border-[#C46A36] border-t-transparent" />

          <p className="font-serif text-3xl">
            Verifying Administrator Access...
          </p>

        </div>

      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0B0B0E] text-[#F2E9DC]">

      {/* =====================================
          ADMIN HEADER
      ===================================== */}

      <header className="border-b border-white/10 bg-[#17171C] px-6 py-5">

        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-5">

          <Link
            href="/admin"
            className="flex items-center gap-4"
          >

            <div className="flex h-12 w-12 items-center justify-center border border-[#C46A36] font-serif text-xl text-[#E0A15C]">
              V&F
            </div>

            <div>

              <h1 className="font-serif text-2xl tracking-widest">
                VELVET & FLAME
              </h1>

              <p className="mt-1 text-[10px] uppercase tracking-[0.25em] text-[#E0A15C]">
                Administration Portal
              </p>

            </div>

          </Link>

          <AuthButtons />

        </div>

      </header>

      {/* =====================================
          ADMIN LAYOUT
      ===================================== */}

      <div className="mx-auto grid min-h-screen max-w-[1600px] lg:grid-cols-[250px_1fr]">

        {/* REUSABLE ADMIN SIDEBAR */}

        <AdminSidebar />

        {/* MAIN CONTENT */}

        <section className="min-w-0 p-6 sm:p-10">

          {/* PAGE HEADING */}

          <div className="mb-10">

            <p className="mb-3 text-xs uppercase tracking-[0.3em] text-[#E0A15C]">
              Account and Security
            </p>

            <h2 className="font-serif text-5xl sm:text-6xl">

              Account{" "}

              <span className="italic text-[#E0A15C]">
                Settings
              </span>

            </h2>

            <p className="mt-4 text-sm leading-7 text-[#BCAF9F]">
              Manage your administrator account
              and protect your login credentials.
            </p>

          </div>

          {/* =====================================
              ADMINISTRATOR PROFILE
          ===================================== */}

          <div className="mb-8 border border-white/10 bg-[#17171C] p-7 sm:p-9">

            <div className="mb-8 flex items-center gap-5">

              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-[#C46A36] bg-[#0B0B0E] font-serif text-4xl text-[#E0A15C]">

                {user?.name
                  .charAt(0)
                  .toUpperCase() || "A"}

              </div>

              <div>

                <p className="mb-2 text-[10px] uppercase tracking-widest text-[#E0A15C]">
                  Administrator Profile
                </p>

                <h3 className="font-serif text-4xl">
                  {user?.name}
                </h3>

                <p className="mt-2 text-xs text-green-300">
                  Active Account
                </p>

              </div>

            </div>

            <div className="grid gap-6 border-t border-white/10 pt-7 sm:grid-cols-2">

              <div>

                <p className="mb-3 text-xs uppercase tracking-widest text-[#BCAF9F]">
                  Full Name
                </p>

                <p className="text-lg">
                  {user?.name}
                </p>

              </div>

              <div>

                <p className="mb-3 text-xs uppercase tracking-widest text-[#BCAF9F]">
                  Email Address
                </p>

                <p className="break-all text-lg">
                  {user?.email}
                </p>

              </div>

              <div>

                <p className="mb-3 text-xs uppercase tracking-widest text-[#BCAF9F]">
                  Account Role
                </p>

                <p className="text-lg text-[#E0A15C]">
                  Administrator
                </p>

              </div>

              <div>

                <p className="mb-3 text-xs uppercase tracking-widest text-[#BCAF9F]">
                  Authentication Provider
                </p>

                <p className="text-lg">
                  Better Auth
                </p>

              </div>

            </div>

          </div>

          {/* =====================================
              PASSWORD CHANGE SECTION
          ===================================== */}

          <div className="grid items-start gap-7 xl:grid-cols-[1fr_320px]">

            <article className="border border-white/10 bg-[#17171C] p-7 sm:p-9">

              <div className="mb-8">

                <p className="mb-3 text-xs uppercase tracking-widest text-[#E0A15C]">
                  Security Settings
                </p>

                <h3 className="font-serif text-4xl">
                  Change Password
                </h3>

                <p className="mt-4 text-sm leading-7 text-[#BCAF9F]">
                  Enter your existing password to
                  securely update your credentials.
                </p>

              </div>

              {/* SUCCESS MESSAGE */}

              {success && (

                <div
                  role="status"
                  className="mb-6 border border-green-500/30 bg-green-500/10 p-5 text-sm leading-7 text-green-300"
                >
                  {success}
                </div>

              )}

              {/* ERROR MESSAGE */}

              {error && (

                <div
                  role="alert"
                  className="mb-6 border border-red-500/30 bg-red-500/10 p-5 text-sm leading-7 text-red-300"
                >
                  {error}
                </div>

              )}

              <form
                onSubmit={handlePasswordChange}
                className="space-y-7"
              >

                {/* CURRENT PASSWORD */}

                <div>

                  <label
                    htmlFor="current-password"
                    className="mb-3 block text-sm font-medium"
                  >
                    Current Password
                  </label>

                  <input
                    id="current-password"
                    type={
                      showPasswords
                        ? "text"
                        : "password"
                    }
                    value={currentPassword}
                    onChange={(event) =>
                      setCurrentPassword(
                        event.target.value
                      )
                    }
                    placeholder="Enter current password"
                    autoComplete="current-password"
                    maxLength={128}
                    required
                    disabled={saving}
                    className={inputStyle}
                  />

                </div>

                {/* NEW PASSWORD */}

                <div>

                  <label
                    htmlFor="new-password"
                    className="mb-3 block text-sm font-medium"
                  >
                    New Password
                  </label>

                  <div className="relative">

                    <input
                      id="new-password"
                      type={
                        showPasswords
                          ? "text"
                          : "password"
                      }
                      value={newPassword}
                      onChange={(event) =>
                        setNewPassword(
                          event.target.value
                        )
                      }
                      placeholder="Enter new password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      required
                      disabled={saving}
                      className={`${inputStyle} pr-14`}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPasswords(
                          !showPasswords
                        )
                      }
                      aria-label={
                        showPasswords
                          ? "Hide passwords"
                          : "Show passwords"
                      }
                      aria-pressed={showPasswords}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#E0A15C]"
                    >

                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >

                        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />

                        <circle
                          cx="12"
                          cy="12"
                          r="3"
                        />

                        {showPasswords && (

                          <path d="M3 3l18 18" />

                        )}

                      </svg>

                    </button>

                  </div>

                </div>

                {/* CONFIRM PASSWORD */}

                <div>

                  <label
                    htmlFor="confirm-password"
                    className="mb-3 block text-sm font-medium"
                  >
                    Confirm New Password
                  </label>

                  <input
                    id="confirm-password"
                    type={
                      showPasswords
                        ? "text"
                        : "password"
                    }
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(
                        event.target.value
                      )
                    }
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    disabled={saving}
                    className={inputStyle}
                  />

                  {confirmPassword && (

                    <p
                      className={`mt-3 text-xs ${
                        confirmPassword ===
                        newPassword
                          ? "text-green-300"
                          : "text-red-300"
                      }`}
                    >

                      {confirmPassword ===
                      newPassword
                        ? "✓ Passwords match"
                        : "✕ Passwords do not match"}

                    </p>

                  )}

                </div>

                {/* SESSION SECURITY */}

                <div className="border border-[#C46A36]/30 bg-[#0B0B0E] p-5">

                  <p className="text-sm font-semibold text-[#E0A15C]">
                    Session Protection
                  </p>

                  <p className="mt-3 text-xs leading-6 text-[#BCAF9F]">
                    Changing your password will revoke
                    your other active sessions. Your
                    current session will normally remain
                    signed in.
                  </p>

                </div>

                {/* SUBMIT BUTTON */}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full bg-[#C46A36] px-7 py-4 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329] disabled:cursor-not-allowed disabled:opacity-50"
                >

                  {saving
                    ? "Updating Password..."
                    : "Update Password"}

                </button>

              </form>

            </article>

            {/* =====================================
                PASSWORD REQUIREMENTS SIDEBAR
            ===================================== */}

            <aside className="space-y-6">

              <div className="border border-white/10 bg-[#17171C] p-7">

                <h3 className="font-serif text-3xl">
                  Password Requirements
                </h3>

                <p className="mt-4 text-xs leading-6 text-[#BCAF9F]">
                  Your new password should meet all
                  the following requirements.
                </p>

                <div className="mt-6 space-y-5">

                  {passwordRequirements.map(
                    (requirement) => (

                      <div
                        key={requirement.label}
                        className="flex items-center gap-3"
                      >

                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${
                            requirement.valid
                              ? "border-green-500/40 bg-green-500/10 text-green-300"
                              : "border-white/20 text-[#BCAF9F]"
                          }`}
                        >

                          {requirement.valid
                            ? "✓"
                            : "–"}

                        </span>

                        <span
                          className={`text-xs ${
                            requirement.valid
                              ? "text-green-300"
                              : "text-[#BCAF9F]"
                          }`}
                        >
                          {requirement.label}
                        </span>

                      </div>

                    )
                  )}

                </div>

                {/* PASSWORD REQUIREMENTS PROGRESS */}

                <div className="mt-8">

                  <div className="mb-3 flex items-center justify-between">

                    <span className="text-xs text-[#BCAF9F]">
                      Requirements met
                    </span>

                    <span className="text-xs text-[#E0A15C]">
                      {requirementsMet}/5
                    </span>

                  </div>

                  <div
                    role="progressbar"
                    aria-label="Password requirements met"
                    aria-valuemin={0}
                    aria-valuemax={5}
                    aria-valuenow={requirementsMet}
                    className="h-2 overflow-hidden bg-white/10"
                  >

                    <div
                      className={`h-full transition-all ${
                        passwordIsStrong
                          ? "bg-green-500"
                          : "bg-[#C46A36]"
                      }`}
                      style={{
                        width: `${requirementsMet * 20}%`,
                      }}
                    />

                  </div>

                </div>

                <p className="mt-5 text-xs leading-6 text-[#BCAF9F]">
                  Use a unique password that you do
                  not use for other accounts.
                </p>

              </div>

              {/* AUTHENTICATION INFORMATION */}

              <div className="border border-[#C46A36]/30 bg-[#17171C] p-7">

                <div className="mb-4 text-[#E0A15C]">

                  <svg
                    width="30"
                    height="30"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >

                    <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />

                    <path d="m9 12 2 2 4-4" />

                  </svg>

                </div>

                <h3 className="font-serif text-2xl">
                  Secure Authentication
                </h3>

                <p className="mt-4 text-xs leading-7 text-[#BCAF9F]">
                  Password verification, hashing
                  and session management are handled
                  through Better Auth. Stored passwords
                  are not exposed in the management
                  interface.
                </p>

              </div>

            </aside>

          </div>

          {/* FOOTER */}

          <footer className="mt-12 border-t border-white/10 py-8 text-center text-xs text-[#888078]">

            &copy; {new Date().getFullYear()} Velvet & Flame.
            Administration Portal.

          </footer>

        </section>

      </div>

    </main>
  );
}