"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signUp } from "@/lib/auth-client";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (loading) return;

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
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

    try {
      setLoading(true);

      const result = await signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      if (result.error) {
        setError(
          result.error.message ||
          "Unable to create your account."
        );
        return;
      }

      router.replace("/menu");
      router.refresh();
    } catch {
      setError(
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputStyle =
    "w-full border border-white/15 bg-[#0B0B0E] px-4 py-4 text-sm text-[#F2E9DC] outline-none transition placeholder:text-[#81776F] focus:border-[#C46A36]";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B0B0E] px-5 py-16 text-[#F2E9DC]">

      {/* BACKGROUND EFFECT */}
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

        {/* REGISTRATION FORM */}
        <div className="border border-[#C46A36]/30 bg-[#17171C] p-7 shadow-2xl sm:p-10">

          <div className="mb-8 text-center">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#E0A15C]">
              Join Our Table
            </p>

            <h2 className="font-serif text-4xl">
              Create Your Account
            </h2>

            <p className="mt-4 text-sm leading-6 text-[#BCAF9F]">
              An extraordinary dining experience awaits.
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
            onSubmit={handleRegister}
            className="space-y-6"
          >

            {/* FULL NAME */}
            <div>
              <label
                htmlFor="name"
                className="mb-2 block text-sm font-medium"
              >
                Full Name
              </label>

              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
                maxLength={100}
                required
                disabled={loading}
                className={inputStyle}
              />
            </div>

            {/* EMAIL */}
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
                onChange={(e) => setEmail(e.target.value)}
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
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  required
                  disabled={loading}
                  className={`${inputStyle} pr-20`}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  aria-label={
                    showPassword
                      ? "Hide passwords"
                      : "Show passwords"
                  }
                  aria-pressed={showPassword}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#E0A15C]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <p className="mt-2 text-xs text-[#BCAF9F]">
                Minimum 8 characters.
              </p>
            </div>

            {/* CONFIRM PASSWORD */}
            <div>
              <label
                htmlFor="confirm-password"
                className="mb-2 block text-sm font-medium"
              >
                Confirm Password
              </label>

              <input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(e.target.value)
                }
                placeholder="Confirm your password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                disabled={loading}
                className={inputStyle}
              />
            </div>

            {/* REGISTER BUTTON */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#C46A36] px-6 py-4 text-sm font-bold uppercase tracking-widest text-white transition hover:bg-[#A85329] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Creating Account..."
                : "Create Account"}
            </button>
          </form>

          {/* LOGIN LINK */}
          <p className="mt-8 text-center text-sm text-[#BCAF9F]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#E0A15C] transition hover:text-white"
            >
              Sign In
            </Link>
          </p>
        </div>

        {/* BACK TO HOME */}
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