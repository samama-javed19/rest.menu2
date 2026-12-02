"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (loading) return;

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const result = await signIn.email({
        email: email.trim().toLowerCase(),
        password,
        rememberMe,
      });

      if (result.error) {
        setError(
          "Unable to sign in. Please check your email and password."
        );
        return;
      }

      router.replace("/menu");
      router.refresh();

    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle =
    "w-full border border-white/15 bg-[#0B0B0E] px-4 py-4 text-sm text-[#F2E9DC] outline-none transition placeholder:text-[#81776F] focus:border-[#C46A36]";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B0B0E] px-5 py-16 text-[#F2E9DC]">

      {/* BACKGROUND GLOW */}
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

            <p className="mt-3 text-[10px] uppercase tracking-[0.2em] text-[#E0A15C]">
              The Art of Fire. The Taste of Luxury.
            </p>
          </Link>
        </div>

        {/* LOGIN CARD */}
        <div className="border border-[#C46A36]/30 bg-[#17171C] p-7 shadow-2xl sm:p-10">

          <div className="mb-8 text-center">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#E0A15C]">
              Your Table Awaits
            </p>

            <h2 className="font-serif text-5xl">
              Welcome Back
            </h2>

            <p className="mt-4 text-sm leading-6 text-[#BCAF9F]">
              Sign in to continue your extraordinary dining
              experience.
            </p>
          </div>

          {/* ERROR MESSAGE */}
          {error && (
            <div
              role="alert"
              className="mb-6 border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          <form
            onSubmit={handleLogin}
            className="space-y-6"
          >

            {/* EMAIL ADDRESS */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium"
              >
                Email Address
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="Enter your email address"
                autoComplete="email"
                required
                disabled={loading}
                className={inputStyle}
              />
            </div>

            {/* PASSWORD */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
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
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#E0A15C] transition hover:text-white"
                >
                  {showPassword ? (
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
                      <path d="m3 3 18 18" />
                      <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" />
                      <path d="M9.9 5.2A11 11 0 0 1 12 5c6 0 10 7 10 7a14 14 0 0 1-3 3.8" />
                      <path d="M6.5 6.5C3.6 8.4 2 12 2 12s4 7 10 7a10 10 0 0 0 4.5-1.1" />
                    </svg>
                  ) : (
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
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* REMEMBER ME */}
            <div className="flex items-center">
              <label className="flex cursor-pointer items-center gap-3 text-sm text-[#BCAF9F]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) =>
                    setRememberMe(event.target.checked)
                  }
                  disabled={loading}
                  className="h-4 w-4 accent-[#C46A36]"
                />

                Remember me
              </label>
            </div>

            {/* LOGIN BUTTON */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#C46A36] px-6 py-4 text-sm font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>

          </form>

          {/* REGISTER LINK */}
          <div className="mt-8 border-t border-white/10 pt-6">
            <p className="text-center text-sm text-[#BCAF9F]">
              New to Velvet & Flame?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#E0A15C] transition hover:text-white"
              >
                Create an account
              </Link>
            </p>
          </div>

        </div>

        {/* BACK TO HOMEPAGE */}
        <div className="mt-8 text-center">
          <Link
            href="/"
            className="text-xs uppercase tracking-widest text-[#BCAF9F] transition hover:text-[#E0A15C]"
          >
            &larr; Back to Restaurant
          </Link>
        </div>

      </div>
    </main>
  );
}