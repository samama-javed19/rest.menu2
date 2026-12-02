"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { signOut, useSession } from "@/lib/auth-client";
import { useCart } from "@/context/cart-context";

export default function AuthButtons() {
  const router = useRouter();

  const { data: session, isPending, error } = useSession();

  const { totalItems, clearCart } = useCart();

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const user = session?.user as
    | {
        id: string;
        name: string;
        email: string;
        role?: string | null;
      }
    | undefined;

  const role = user?.role;

  // ==========================================
  // LOGOUT FUNCTIONALITY
  // ==========================================

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      const result = await signOut();

      if (result.error) {
        setLogoutError(
          "Unable to log out. Please try again."
        );
        return;
      }

      clearCart();

      if (role === "admin") {
        router.replace("/admin/login");
      } else if (role === "waiter") {
        router.replace("/waiter/login");
      } else {
        router.replace("/");
      }

      router.refresh();

    } catch {
      setLogoutError(
        "Something went wrong. Please try again."
      );
    } finally {
      setLoggingOut(false);
    }
  }

  // ==========================================
  // SESSION LOADING
  // ==========================================

  if (isPending) {
    return (
      <span className="text-xs uppercase tracking-widest text-[#BCAF9F]">
        Loading...
      </span>
    );
  }

  // ==========================================
  // SESSION ERROR
  // ==========================================

  if (error) {
    return (
      <span
        role="alert"
        className="text-xs text-red-300"
      >
        Unable to check session.
      </span>
    );
  }

  // ==========================================
  // GUEST NAVIGATION
  // ==========================================

  if (!user) {
    return (
      <div className="flex flex-wrap items-center gap-3">

        <Link
          href="/login"
          className="border border-[#C46A36] px-5 py-3 text-xs font-semibold uppercase tracking-widest text-[#E0A15C] transition hover:bg-[#C46A36] hover:text-white"
        >
          Login
        </Link>

        <Link
          href="/register"
          className="bg-[#C46A36] px-5 py-3 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-[#A85329]"
        >
          Sign Up
        </Link>

      </div>
    );
  }

  // ==========================================
  // ROLE-SPECIFIC NAVIGATION
  // ==========================================

  const isAdmin = role === "admin";
  const isWaiter = role === "waiter";
  const isCustomer = role === "user";

  const profileLink = isAdmin
    ? "/admin"
    : isWaiter
      ? "/waiter"
      : isCustomer
        ? "/account"
        : "/";

  const profileLabel = isAdmin
    ? "Administrator"
    : isWaiter
      ? "Waiter"
      : isCustomer
        ? "My Account"
        : "Account";

  return (
    <div className="flex flex-col gap-2">

      <div className="flex flex-wrap items-center gap-4">

        {/* CUSTOMER SHOPPING CART */}

        {isCustomer && (

          <Link
            href="/cart"
            aria-label={`Shopping cart, ${totalItems} items`}
            title="View shopping cart"
            className="relative flex h-11 w-11 shrink-0 items-center justify-center border border-[#C46A36]/50 text-[#E0A15C] transition hover:border-[#C46A36] hover:bg-[#C46A36]/10"
          >

            <svg
              width="23"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />

              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>

            {totalItems > 0 && (
              <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#C46A36] px-1 text-[10px] font-bold text-white">

                {totalItems > 99
                  ? "99+"
                  : totalItems}

              </span>
            )}

          </Link>

        )}

        {/* ROLE-SPECIFIC PROFILE */}

        <Link
          href={profileLink}
          aria-label={`Open ${profileLabel}`}
          className="group flex items-center gap-3"
        >

          {/* PROFILE ICON */}

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C46A36] bg-[#17171C] font-serif text-lg text-[#E0A15C] transition group-hover:bg-[#C46A36] group-hover:text-white">

            {isAdmin ? (

              <svg
                width="23"
                height="23"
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

            ) : isWaiter ? (

              <svg
                width="23"
                height="23"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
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

                <path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4" />
              </svg>

            ) : (

              user.name?.charAt(0).toUpperCase() || "U"

            )}

          </div>

          {/* USER NAME AND ROLE */}

          <div>

            <p className="text-[10px] uppercase tracking-widest text-[#E0A15C]">
              {profileLabel}
            </p>

            <p className="max-w-32 truncate text-sm font-semibold text-[#F2E9DC] transition group-hover:text-[#E0A15C]">
              {user.name}
            </p>

          </div>

          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-[#E0A15C]"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>

        </Link>

        {/* LOGOUT BUTTON */}

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="border border-[#C46A36] px-5 py-3 text-xs font-semibold uppercase tracking-widest text-[#E0A15C] transition hover:bg-[#C46A36] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >

          {loggingOut
            ? "Logging Out..."
            : "Logout"}

        </button>

      </div>

      {/* LOGOUT ERROR */}

      {logoutError && (

        <p
          role="alert"
          className="text-xs text-red-300"
        >
          {logoutError}
        </p>

      )}

    </div>
  );
}