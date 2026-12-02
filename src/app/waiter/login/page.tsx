"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  authClient,
  signIn,
  signOut,
} from "@/lib/auth-client";

export default function WaiterLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // WAITER AUTHENTICATION
  // ==========================================

  async function handleLogin(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const result = await signIn.email({
        email: email.trim().toLowerCase(),
        password,
        rememberMe: false,
      });

      if (result.error) {
        setError(
          "Invalid credentials or inactive staff account."
        );

        return;
      }

      // VERIFY AUTHENTICATED ACCOUNT ROLE

      const sessionResult = await authClient.getSession();

      const user = sessionResult.data?.user as
        | {
            role?: string;
            banned?: boolean;
          }
        | undefined;

      // REJECT CUSTOMER AND ADMINISTRATOR ACCOUNTS

      if (
        sessionResult.error ||
        !user ||
        user.role !== "waiter" ||
        user.banned
      ) {
        await signOut();

        setError(
          "Access denied. Only authorised waiter accounts are permitted."
        );

        return;
      }

      // REDIRECT TO WAITER DASHBOARD

      router.replace("/waiter");
      router.refresh();

    } catch {
      setError(
        "Unable to sign in. Please try again."
      );

    } finally {
      setLoading(false);
    }
  }

  const inputStyle =
    "w-full border border-white/15 bg-[#0B0B0E] px-4 py-4 text-sm text-[#F2E9DC] outline-none transition placeholder:text-[#81776F] focus:border-[#C46A36]";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B0B0E] px-5 py-16 text-[#F2E9DC]">

      {/* BACKGROUND ACCENTS */}

      <div className="pointer-events-none absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-[#C46A36]/10 blur-3xl" />

      <div className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-[#E0A15C]/5 blur-3xl" />

      <div className="relative w-full max-w-lg">

        {/* RESTAURANT BRANDING */}

        <div className="mb-10 text-center">

          <Link
            href="/"
            className="inline-flex flex-col items-center"
          >

            <div className="mb-5 flex h-16 w-16 items-center justify-center border border-[#C46A36] font-serif text-3xl text-[#E0A15C]">
              V&F
            </div>

            <h1 className="font-serif text-3xl tracking-widest">
              VELVET & FLAME
            </h1>

            <p className="mt-3 text-[10px] uppercase tracking-[0.25em] text-[#E0A15C]">
              Restaurant Management System
            </p>

          </Link>

        </div>

        {/* WAITER LOGIN CARD */}

        <div className="border border-[#C46A36]/30 bg-[#17171C] p-7 shadow-2xl sm:p-10">

          <div className="mb-8 text-center">

            {/* WAITER ICON */}

            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#C46A36]/50 bg-[#C46A36]/10">

              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#E0A15C"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect
                  x="5"
                  y="4"
                  width="14"
                  height="17"
                  rx="2"
                />

                <path d="M9 4V2h6v2" />
                <path d="M9 10h6" />
                <path d="M9 14h6" />
                <path d="M9 18h4" />

              </svg>

            </div>

            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#E0A15C]">
              Authorised Staff Only
            </p>

            <h2 className="font-serif text-4xl sm:text-5xl">
              Waiter Login
            </h2>

            <p className="mt-4 text-sm leading-6 text-[#BCAF9F]">
              Access your assigned restaurant workspace
              to review and complete customer orders.
            </p>

          </div>

          {/* ERROR MESSAGE */}

          {error && (

            <div
              role="alert"
              className="mb-6 border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm leading-6 text-red-300"
            >
              {error}
            </div>

          )}

          {/* LOGIN FORM */}

          <form
            onSubmit={handleLogin}
            className="space-y-6"
          >

            {/* STAFF EMAIL */}

            <div>

              <label
                htmlFor="waiter-email"
                className="mb-2 block text-sm font-medium"
              >
                Staff Email Address
              </label>

              <input
                id="waiter-email"
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="Enter your staff email"
                autoComplete="email"
                required
                disabled={loading}
                className={inputStyle}
              />

            </div>

            {/* STAFF PASSWORD */}

            <div>

              <label
                htmlFor="waiter-password"
                className="mb-2 block text-sm font-medium"
              >
                Password
              </label>

              <div className="relative">

                <input
                  id="waiter-password"
                  type={
                    showPassword ? "text" : "password"
                  }
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  disabled={loading}
                  className={`${inputStyle} pr-14`}
                />

                {/* PASSWORD VISIBILITY */}

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  aria-pressed={showPassword}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#E0A15C]"
                >

                  <svg
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >

                    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />

                    <circle cx="12" cy="12" r="3" />

                    {showPassword && (
                      <path d="M3 3l18 18" />
                    )}

                  </svg>

                </button>

              </div>

            </div>

            {/* SIGN IN BUTTON */}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#C46A36] px-6 py-4 text-sm font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329] disabled:cursor-not-allowed disabled:opacity-60"
            >

              {loading
                ? "Verifying Credentials..."
                : "Access Staff Dashboard"}

            </button>

          </form>

          {/* STAFF PERMISSIONS */}

          <div className="mt-8 border border-white/10 bg-[#0B0B0E] p-5">

            <p className="mb-4 text-[10px] uppercase tracking-widest text-[#E0A15C]">
              Your Workspace
            </p>

            <div className="space-y-3 text-xs text-[#BCAF9F]">

              <div className="flex items-center gap-3">

                <span className="text-green-300">
                  ✓
                </span>

                View customer orders

              </div>

              <div className="flex items-center gap-3">

                <span className="text-green-300">
                  ✓
                </span>

                Review ordered dishes

              </div>

              <div className="flex items-center gap-3">

                <span className="text-green-300">
                  ✓
                </span>

                Mark orders as completed

              </div>

            </div>

          </div>

          {/* ACCOUNT SUPPORT */}

          <div className="mt-8 border-t border-white/10 pt-6">

            <p className="text-center text-xs leading-6 text-[#BCAF9F]">

              Staff accounts are created and managed
              by the restaurant administrator.
              Contact your administrator if you need
              account assistance or a password reset.

            </p>

            <p className="mt-4 text-center text-[10px] uppercase tracking-widest text-[#E0A15C]">
              Protected by Better Auth
            </p>

          </div>

        </div>

        {/* NAVIGATION LINKS */}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-6">

          <Link
            href="/"
            className="text-xs uppercase tracking-widest text-[#BCAF9F] transition hover:text-[#E0A15C]"
          >
            &larr; Back to Restaurant
          </Link>

          <span className="text-white/20">
            |
          </span>

          <Link
            href="/admin/login"
            className="text-xs uppercase tracking-widest text-[#BCAF9F] transition hover:text-[#E0A15C]"
          >
            Admin Login
          </Link>

        </div>

      </div>

    </main>
  );
}