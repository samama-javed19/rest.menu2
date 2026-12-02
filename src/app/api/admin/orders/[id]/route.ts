import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema";
import { authorizeRequest } from "@/lib/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// ==========================================
// ERROR RESPONSE
// ==========================================

function orderError(message: string, status: number) {
  return Response.json(
    {
      success: false,
      message,
    },
    { status }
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
// VALIDATE ORDER UUID
// ==========================================

function isValidOrderId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    id
  );
}

// ==========================================
// PATCH — MARK ORDER AS COMPLETED
// ==========================================

export async function PATCH(
  request: Request,
  context: RouteContext
) {
  try {
    // VERIFY REQUEST ORIGIN

    if (!isTrustedRequest(request)) {
      return orderError(
        "Invalid request origin.",
        403
      );
    }

    // REQUIRE ADMINISTRATOR OR WAITER ROLE

    const authorization = await authorizeRequest(
      request,
      ["admin", "waiter"]
    );

    if (!authorization.authorized) {
      return authorization.response;
    }

    // VALIDATE ORDER ID

    const { id } = await context.params;

    if (!isValidOrderId(id)) {
      return orderError(
        "Invalid order reference.",
        400
      );
    }

    // READ REQUEST BODY

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return orderError(
        "Invalid request body.",
        400
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return orderError(
        "Invalid order update.",
        400
      );
    }

    const data = body as Record<string, unknown>;

    // ONLY ALLOW STATUS COMPLETION

    if (
      Object.keys(data).length !== 1 ||
      data.status !== "completed"
    ) {
      return orderError(
        "Only marking an order as completed is permitted.",
        400
      );
    }

    // MARK PENDING ORDER AS COMPLETED

    const [updatedOrder] = await db
      .update(orders)
      .set({
        status: "completed",
        completedAt: new Date(),
      })
      .where(
        and(
          eq(orders.id, id),
          eq(orders.status, "pending")
        )
      )
      .returning({
        id: orders.id,
        status: orders.status,
        completedAt: orders.completedAt,
        totalAmount: orders.totalAmount,
      });

    // HANDLE MISSING OR ALREADY COMPLETED ORDER

    if (!updatedOrder) {
      const [existingOrder] = await db
        .select({
          id: orders.id,
          status: orders.status,
        })
        .from(orders)
        .where(eq(orders.id, id))
        .limit(1);

      if (!existingOrder) {
        return orderError(
          "Order not found.",
          404
        );
      }

      return orderError(
        "This order has already been completed.",
        409
      );
    }

    // RETURN SUCCESSFUL UPDATE

    return Response.json({
      success: true,

      message: "Order marked as completed successfully.",

      order: updatedOrder,
    });

  } catch (error) {
    console.error(
      "Order completion failed:",
      error
    );

    return orderError(
      "Unable to complete the order. Please try again.",
      500
    );
  }
}