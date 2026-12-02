import { desc, eq } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { authorizeRequest } from "@/lib/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ==========================================
// ERROR RESPONSE
// ==========================================

function staffError(message: string, status: number) {
  return Response.json(
    {
      success: false,
      message,
    },
    {
      status,
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}

// ==========================================
// REQUEST ORIGIN VALIDATION
// ==========================================

function isTrustedRequest(request: Request) {
  const origin = request.headers.get("origin");

  const trustedOrigin = new URL(
    process.env.BETTER_AUTH_URL || request.url
  ).origin;

  return origin === trustedOrigin;
}

// ==========================================
// GET — RETRIEVE WAITER ACCOUNTS
// ==========================================

export async function GET(request: Request) {
  try {
    // REQUIRE ADMINISTRATOR ROLE

    const authorization = await authorizeRequest(
      request,
      ["admin"]
    );

    if (!authorization.authorized) {
      return authorization.response;
    }

    // RETRIEVE WAITER ACCOUNTS

    const staff = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        banned: user.banned,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })
      .from(user)
      .where(eq(user.role, "waiter"))
      .orderBy(desc(user.createdAt));

    // CALCULATE STAFF STATISTICS

    const activeStaff = staff.filter(
      (member) => !member.banned
    ).length;

    const inactiveStaff = staff.filter(
      (member) => member.banned
    ).length;

    return Response.json(
      {
        success: true,

        count: staff.length,

        statistics: {
          total: staff.length,
          active: activeStaff,
          inactive: inactiveStaff,
        },

        staff,
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );

  } catch (error) {
    console.error(
      "Staff retrieval failed:",
      error
    );

    return staffError(
      "Unable to retrieve staff accounts.",
      500
    );
  }
}

// ==========================================
// POST — CREATE WAITER ACCOUNT
// ==========================================

export async function POST(request: Request) {
  try {
    // VALIDATE REQUEST ORIGIN

    if (!isTrustedRequest(request)) {
      return staffError(
        "Invalid request origin.",
        403
      );
    }

    // REQUIRE ADMINISTRATOR ROLE

    const authorization = await authorizeRequest(
      request,
      ["admin"]
    );

    if (!authorization.authorized) {
      return authorization.response;
    }

    // READ REQUEST BODY

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return staffError(
        "Invalid request body.",
        400
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return staffError(
        "Invalid staff account data.",
        400
      );
    }

    const data = body as Record<string, unknown>;

    // VALIDATE FULL NAME

    const name =
      typeof data.name === "string"
        ? data.name.trim()
        : "";

    if (name.length < 2 || name.length > 100) {
      return staffError(
        "Name must contain between 2 and 100 characters.",
        400
      );
    }

    // VALIDATE EMAIL

    const email =
      typeof data.email === "string"
        ? data.email.trim().toLowerCase()
        : "";

    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !emailPattern.test(email) ||
      email.length > 254
    ) {
      return staffError(
        "Please enter a valid email address.",
        400
      );
    }

    // VALIDATE PASSWORD

    const password =
      typeof data.password === "string"
        ? data.password
        : "";

    if (
      password.length < 8 ||
      password.length > 128
    ) {
      return staffError(
        "Password must contain between 8 and 128 characters.",
        400
      );
    }

    const strongPassword =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$/;

    if (!strongPassword.test(password)) {
      return staffError(
        "Password must include an uppercase letter, a lowercase letter, a number and a special character.",
        400
      );
    }

    // PREVENT UNAUTHORISED ROLE ASSIGNMENT

    if (
      data.role !== undefined &&
      data.role !== "waiter"
    ) {
      return staffError(
        "Only waiter accounts can be created here.",
        403
      );
    }

    // CHECK WHETHER EMAIL ALREADY EXISTS

    const [existingUser] = await db
      .select({
        id: user.id,
      })
      .from(user)
      .where(eq(user.email, email))
      .limit(1);

    if (existingUser) {
      return staffError(
        "An account with this email already exists.",
        409
      );
    }

    // CREATE ACCOUNT USING BETTER AUTH

    const createdAccount = await auth.api.createUser({
      headers: request.headers,

      body: {
        name,
        email,
        password,
        role: "waiter",
      },
    });

    // RETURN SAFE ACCOUNT INFORMATION

    return Response.json(
      {
        success: true,

        message:
          "Waiter account created successfully.",

        staff: {
          id: createdAccount.user.id,
          name: createdAccount.user.name,
          email: createdAccount.user.email,
          role: "waiter",
        },
      },
      {
        status: 201,

        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );

  } catch (error) {
    console.error("Staff account creation failed.");

    return staffError(
      "Unable to create the waiter account. Please check the details and try again.",
      500
    );
  }
}