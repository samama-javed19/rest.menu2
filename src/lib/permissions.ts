import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

export type Role = "user" | "admin" | "waiter";

type Session = typeof auth.$Infer.Session;

// ==========================================
// GET CURRENT SESSION
// ==========================================

export async function getCurrentSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

// ==========================================
// GET CURRENT USER
// ==========================================

export async function getCurrentUser() {
  const session = await getCurrentSession();

  return session?.user ?? null;
}

// ==========================================
// CHECK ACCOUNT ROLE
// ==========================================

export function hasRole(
  session: Session | null,
  allowedRoles: Role[]
): boolean {
  if (!session?.user) {
    return false;
  }

  if (session.user.banned) {
    return false;
  }

  return allowedRoles.some(
    (role) => session.user.role === role
  );
}

// ==========================================
// PROTECT CUSTOMER PAGES
// ==========================================

export async function requireCustomer() {
  const session = await getCurrentSession();

  if (!session?.user) {
    redirect("/login");
  }

  if (!hasRole(session, ["user"])) {
    redirect("/");
  }

  return session.user;
}

// ==========================================
// PROTECT ADMINISTRATOR PAGES
// ==========================================

export async function requireAdmin() {
  const session = await getCurrentSession();

  if (!session?.user) {
    redirect("/admin/login");
  }

  if (!hasRole(session, ["admin"])) {
    redirect("/");
  }

  return session.user;
}

// ==========================================
// PROTECT WAITER PAGES
// ==========================================

export async function requireWaiter() {
  const session = await getCurrentSession();

  if (!session?.user) {
    redirect("/waiter/login");
  }

  if (!hasRole(session, ["waiter"])) {
    redirect("/");
  }

  return session.user;
}

// ==========================================
// API AUTHORIZATION
// ==========================================

export async function authorizeRequest(
  request: Request,
  allowedRoles: Role[]
) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user) {
    return {
      authorized: false as const,
      response: Response.json(
        {
          success: false,
          message: "Authentication required.",
        },
        {
          status: 401,
        }
      ),
    };
  }

  if (!hasRole(session, allowedRoles)) {
    return {
      authorized: false as const,
      response: Response.json(
        {
          success: false,
          message: "Access denied.",
        },
        {
          status: 403,
        }
      ),
    };
  }

  return {
    authorized: true as const,
    user: session.user,
  };
}