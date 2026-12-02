"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  authClient,
  signIn,
  signOut,
} from "@/lib/auth-client";

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const result = await signIn.email({
        email: email.trim().toLowerCase(),
        password,
        rememberMe: false,
      });

      if (result.error) {
        setError("Invalid email or password.");
        return;
      }

      const sessionResult =
        await authClient.getSession();

      const user = sessionResult.data?.user as
        | {
            role?: string;
            banned?: boolean;
          }
        | undefined;

      if (
        sessionResult.error ||
        !user ||
        user.banned ||
        user.role !== "admin"
      ) {
        const logoutResult = await signOut();

        if (logoutResult.error) {
          setError(
            "Unable to end the session. Please log out."
          );
          return;
        }

        setError(
          "Access denied. Only administrator accounts can use this portal."
        );

        return;
      }

      router.replace("/admin");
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
    "w-full border border-white/15 bg-[#0B0B0E] px-4 py-4 text-sm text-[#F2E9DC] outline-none focus:border-[#C46A36]";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B0B0E] px-5 py-16 text-[#F2E9DC]">

      <div className="pointer-events-none absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-[#C46A36]/10 blur-3xl" />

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
              Administration Portal
            </p>

          </Link>

        </div>

        {/* ADMIN LOGIN CARD */}

        <div className="border border-[#C46A36]/40 bg-[#17171C] p-7 shadow-2xl sm:p-10">

          <div className="mb-8 text-center">

            <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full border border-[#C46A36]/50 text-[#E0A15C]">

              <svg
                width="28"
                height="28"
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

            <p className="mb-3 text-[10px] uppercase tracking-[0.3em] text-[#E0A15C]">
              Restricted Access
            </p>

            <h2 className="font-serif text-5xl">

              Admin{" "}

              <span className="italic text-[#E0A15C]">
                Login
              </span>

            </h2>

            <p className="mt-4 text-sm leading-7 text-[#BCAF9F]">
              Sign in to manage restaurant operations,
              menu items, customer orders and staff accounts.
            </p>

          </div>

          {error && (

            <div
              role="alert"
              className="mb-6 border border-red-500/30 bg-red-500/10 p-4 text-sm leading-6 text-red-300"
            >
              {error}
            </div>

          )}

          <form
            onSubmit={handleLogin}
            className="space-y-6"
          >

            {/* EMAIL */}

            <div>

              <label
                htmlFor="email"
                className="mb-3 block text-sm"
              >
                Administrator Email
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="Enter administrator email"
                autoComplete="email"
                required
                maxLength={254}
                disabled={loading}
                className={inputStyle}
              />

            </div>

            {/* PASSWORD */}

            <div>

              <label
                htmlFor="password"
                className="mb-3 block text-sm"
              >
                Password
              </label>

              <div className="relative">

                <input
                  id="password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
                  maxLength={128}
                  disabled={loading}
                  className={`${inputStyle} pr-14`}
                />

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

            {/* LOGIN BUTTON */}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#C46A36] px-6 py-4 text-xs font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "Verifying Credentials..."
                : "Access Admin Dashboard"}
            </button>

          </form>

          <div className="mt-8 border border-[#C46A36]/20 bg-[#0B0B0E] p-5">

            <p className="text-xs font-semibold uppercase tracking-widest text-[#E0A15C]">
              Authorised Personnel Only
            </p>

            <p className="mt-3 text-xs leading-6 text-[#BCAF9F]">
              This portal is restricted to authorised
              restaurant administrators. Customer and
              waiter accounts cannot access this dashboard.
            </p>

          </div>

        </div>

        {/* OTHER PORTALS */}

        <div className="mt-7 grid grid-cols-2 gap-4">

          <Link
            href="/login"
            className="border border-white/15 bg-[#17171C] px-4 py-4 text-center text-xs text-[#BCAF9F] hover:border-[#C46A36] hover:text-[#E0A15C]"
          >
            Customer Login
          </Link>

          <Link
            href="/waiter/login"
            className="border border-white/15 bg-[#17171C] px-4 py-4 text-center text-xs text-[#BCAF9F] hover:border-[#C46A36] hover:text-[#E0A15C]"
          >
            Waiter Login
          </Link>

        </div>

        <div className="mt-8 text-center">

          <Link
            href="/"
            className="text-xs uppercase tracking-widest text-[#BCAF9F] hover:text-[#E0A15C]"
          >
            &larr; Back to Restaurant
          </Link>

        </div>

      </div>

    </main>
  );
}