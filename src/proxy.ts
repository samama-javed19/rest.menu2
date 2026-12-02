import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

// ==========================================
// PROTECTED ROUTES
// ==========================================

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const isAdminRoute =
    pathname === "/admin" ||
    pathname.startsWith("/admin/");

  const isWaiterRoute =
    pathname === "/waiter" ||
    pathname.startsWith("/waiter/");

  const isCustomerRoute =
    pathname === "/account" ||
    pathname.startsWith("/account/") ||
    pathname === "/cart" ||
    pathname.startsWith("/cart/");

  // ==========================================
  // ALLOW PUBLIC LOGIN PAGES
  // ==========================================

  if (
    pathname === "/admin/login" ||
    pathname === "/waiter/login"
  ) {
    return NextResponse.next();
  }

  // ==========================================
  // DETERMINE REQUIRED ROLE
  // ==========================================

  const requiredRole = isAdminRoute
    ? "admin"
    : isWaiterRoute
      ? "waiter"
      : isCustomerRoute
        ? "user"
        : null;

  if (!requiredRole) {
    return NextResponse.next();
  }

  const loginPath = isAdminRoute
    ? "/admin/login"
    : isWaiterRoute
      ? "/waiter/login"
      : "/login";

  try {
    // ========================================
    // VERIFY SESSION ON THE SERVER
    // ========================================

    const session = await auth.api.getSession({
      headers: request.headers,
    });

    // ========================================
    // REJECT UNAUTHENTICATED VISITORS
    // ========================================

    if (!session?.user) {
      return NextResponse.redirect(
        new URL(loginPath, request.url)
      );
    }

    // ========================================
    // REJECT INACTIVE ACCOUNTS
    // ========================================

    if (session.user.banned) {
      return NextResponse.redirect(
        new URL(loginPath, request.url)
      );
    }

    // ========================================
    // VERIFY ACCOUNT ROLE
    // ========================================

    if (session.user.role !== requiredRole) {
      return NextResponse.redirect(
        new URL("/", request.url)
      );
    }

    // ========================================
    // ALLOW AUTHORISED ACCESS
    // ========================================

    const response = NextResponse.next();

    response.headers.set(
      "Cache-Control",
      "private, no-store"
    );

    return response;

  } catch {
    // DENY ACCESS IF SESSION VERIFICATION FAILS

    return NextResponse.redirect(
      new URL(loginPath, request.url)
    );
  }
}

// ==========================================
// ROUTE MATCHER
// ==========================================

export const config = {
  matcher: [
    "/admin/:path*",
    "/waiter/:path*",
    "/account/:path*",
    "/cart/:path*",
  ],
};