import { eq } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user, session } from "@/lib/db/auth-schema";
import { authorizeRequest } from "@/lib/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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
// VALIDATE REQUEST ORIGIN
// ==========================================

function isTrustedRequest(request: Request) {
  const origin = request.headers.get("origin");

  const trustedOrigin = new URL(
    process.env.BETTER_AUTH_URL || request.url
  ).origin;

  return origin === trustedOrigin;
}

// ==========================================
// FIND WAITER ACCOUNT
// ==========================================

async function findStaffMember(id: string) {
  const [staffMember] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      banned: user.banned,
    })
    .from(user)
    .where(eq(user.id, id))
    .limit(1);

  return staffMember || null;
}

// ==========================================
// PATCH — UPDATE STAFF ACCOUNT
// ==========================================

export async function PATCH(
  request: Request,
  context: RouteContext
) {
  try {
    // VALIDATE REQUEST ORIGIN

    if (!isTrustedRequest(request)) {
      return staffError(
        "Invalid request origin.",
        403
      );
    }

    // VERIFY ADMINISTRATOR PERMISSION

    const authorization = await authorizeRequest(
      request,
      ["admin"]
    );

    if (!authorization.authorized) {
      return authorization.response;
    }

    // RETRIEVE STAFF ID

    const { id } = await context.params;

    if (!id || id.length > 255) {
      return staffError(
        "Invalid staff reference.",
        400
      );
    }

    // PREVENT SELF-MODIFICATION

    if (id === authorization.user.id) {
      return staffError(
        "You cannot modify your own administrator account here.",
        403
      );
    }

    // FIND STAFF MEMBER

    const staffMember = await findStaffMember(id);

    if (!staffMember) {
      return staffError(
        "Staff account not found.",
        404
      );
    }

    // ONLY WAITER ACCOUNTS CAN BE MODIFIED

    if (staffMember.role !== "waiter") {
      return staffError(
        "Only waiter accounts can be managed here.",
        403
      );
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
        "Invalid staff update.",
        400
      );
    }

    const data = body as Record<string, unknown>;

    // ========================================
    // ACTION: EDIT STAFF DETAILS
    // ========================================

    if (data.action === "edit") {
      const name =
        typeof data.name === "string"
          ? data.name.trim()
          : "";

      const email =
        typeof data.email === "string"
          ? data.email.trim().toLowerCase()
          : "";

      if (name.length < 2 || name.length > 100) {
        return staffError(
          "Name must contain between 2 and 100 characters.",
          400
        );
      }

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

      // CHECK FOR DUPLICATE EMAIL

      const [existingUser] = await db
        .select({
          id: user.id,
        })
        .from(user)
        .where(eq(user.email, email))
        .limit(1);

      if (
        existingUser &&
        existingUser.id !== id
      ) {
        return staffError(
          "This email address is already registered.",
          409
        );
      }

      // UPDATE STAFF DETAILS USING BETTER AUTH

      await auth.api.adminUpdateUser({
        headers: request.headers,

        body: {
          userId: id,

          data: {
            name,
            email,
            ...(email !== staffMember.email
              ? { emailVerified: false }
              : {}),
          },
        },
      });

      // REVOKE SESSIONS IF EMAIL HAS CHANGED

      if (email !== staffMember.email) {
        await db
          .delete(session)
          .where(eq(session.userId, id));
      }

      return Response.json({
        success: true,
        message:
          "Staff account updated successfully.",
      });
    }

    // ========================================
    // ACTION: RESET STAFF PASSWORD
    // ========================================

    if (data.action === "reset-password") {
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

      // RESET PASSWORD THROUGH BETTER AUTH

      await auth.api.setUserPassword({
        headers: request.headers,

        body: {
          userId: id,
          newPassword: password,
        },
      });

      // REVOKE ALL EXISTING STAFF SESSIONS

      await db
        .delete(session)
        .where(eq(session.userId, id));

      return Response.json({
        success: true,
        message:
          "Password reset successfully. The staff member must sign in again.",
      });
    }

    // ========================================
    // ACTION: DEACTIVATE STAFF ACCOUNT
    // ========================================

    if (data.action === "deactivate") {
      if (staffMember.banned) {
        return staffError(
          "This staff account is already inactive.",
          409
        );
      }

      await auth.api.banUser({
        headers: request.headers,

        body: {
          userId: id,

          banReason:
            "Account deactivated by restaurant administrator.",
        },
      });

      return Response.json({
        success: true,
        message:
          "Staff account deactivated successfully.",
      });
    }

    // ========================================
    // ACTION: REACTIVATE STAFF ACCOUNT
    // ========================================

    if (data.action === "activate") {
      if (!staffMember.banned) {
        return staffError(
          "This staff account is already active.",
          409
        );
      }

      await auth.api.unbanUser({
        headers: request.headers,

        body: {
          userId: id,
        },
      });

      return Response.json({
        success: true,
        message:
          "Staff account activated successfully.",
      });
    }

    // INVALID OR UNSUPPORTED ACTION

    return staffError(
      "Invalid staff management action.",
      400
    );

  } catch {
    console.error("Staff account update failed.");

    return staffError(
      "Unable to update the staff account.",
      500
    );
  }
}

// ==========================================
// DELETE — PERMANENTLY REMOVE STAFF ACCOUNT
// ==========================================

export async function DELETE(
  request: Request,
  context: RouteContext
) {
  try {
    // VALIDATE REQUEST ORIGIN

    if (!isTrustedRequest(request)) {
      return staffError(
        "Invalid request origin.",
        403
      );
    }

    // VERIFY ADMINISTRATOR PERMISSION

    const authorization = await authorizeRequest(
      request,
      ["admin"]
    );

    if (!authorization.authorized) {
      return authorization.response;
    }

    // VALIDATE STAFF ID

    const { id } = await context.params;

    if (!id || id.length > 255) {
      return staffError(
        "Invalid staff reference.",
        400
      );
    }

    // PREVENT ADMINISTRATOR SELF-DELETION

    if (id === authorization.user.id) {
      return staffError(
        "You cannot delete your own administrator account here.",
        403
      );
    }

    // FIND STAFF MEMBER

    const staffMember = await findStaffMember(id);

    if (!staffMember) {
      return staffError(
        "Staff account not found.",
        404
      );
    }

    // ONLY WAITER ACCOUNTS CAN BE DELETED

    if (staffMember.role !== "waiter") {
      return staffError(
        "Only waiter accounts can be deleted here.",
        403
      );
    }

    // REMOVE ACCOUNT USING BETTER AUTH

    await auth.api.removeUser({
      headers: request.headers,

      body: {
        userId: id,
      },
    });

    return Response.json({
      success: true,
      message:
        "Staff account deleted successfully.",
    });

  } catch {
    console.error("Staff account deletion failed.");

    return staffError(
      "Unable to delete the staff account.",
      500
    );
  }
}