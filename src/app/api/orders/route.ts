import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  menuItems,
  orders,
  orderItems,
} from "@/lib/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ==========================================
// ORDER REQUEST TYPES
// ==========================================

type RequestedItem = {
  menuItemId: number;
  quantity: number;
};

const MAX_DISTINCT_ITEMS = 100;
const MAX_QUANTITY = 99;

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
// VALIDATE ORDER ITEMS
// ==========================================

function validateItems(
  value: unknown
): RequestedItem[] | null {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > MAX_DISTINCT_ITEMS
  ) {
    return null;
  }

  const validatedItems: RequestedItem[] = [];
  const usedIds = new Set<number>();

  for (const item of value) {
    if (!item || typeof item !== "object") {
      return null;
    }

    const { menuItemId, quantity } = item;

    if (
      typeof menuItemId !== "number" ||
      !Number.isSafeInteger(menuItemId) ||
      menuItemId <= 0 ||
      menuItemId > 2147483647
    ) {
      return null;
    }

    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_QUANTITY
    ) {
      return null;
    }

    if (usedIds.has(menuItemId)) {
      return null;
    }

    usedIds.add(menuItemId);

    validatedItems.push({
      menuItemId,
      quantity,
    });
  }

  return validatedItems;
}

// ==========================================
// POST — PLACE A NEW ORDER
// ==========================================

export async function POST(request: Request) {
  try {
    // Verify the request origin.

    const origin = request.headers.get("origin");

    const trustedOrigin = new URL(
      process.env.BETTER_AUTH_URL || request.url
    ).origin;

    if (origin !== trustedOrigin) {
      return orderError("Invalid request origin.", 403);
    }

    // Verify Better Auth session.

    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user) {
      return orderError(
        "Please log in before placing an order.",
        401
      );
    }

    // Only customer accounts may place orders.

    if (session.user.role !== "user") {
      return orderError(
        "Only customers can place orders.",
        403
      );
    }

    // Read the request body safely.

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return orderError("Invalid request body.", 400);
    }

    if (!body || typeof body !== "object") {
      return orderError("Invalid order request.", 400);
    }

    const requestedItems = validateItems(
      (body as Record<string, unknown>).items
    );

    if (!requestedItems) {
      return orderError(
        "Your cart contains invalid items or quantities.",
        400
      );
    }

    // Retrieve dish IDs.

    const requestedIds = requestedItems.map(
      (item) => item.menuItemId
    );

    // Retrieve actual prices from Neon.

    const availableDishes = await db
      .select({
        id: menuItems.id,
        name: menuItems.name,
        price: menuItems.price,
      })
      .from(menuItems)
      .where(
        and(
          inArray(menuItems.id, requestedIds),
          eq(menuItems.isAvailable, true)
        )
      );

    // Check that every requested dish is available.

    if (availableDishes.length !== requestedIds.length) {
      return orderError(
        "One or more dishes are no longer available.",
        409
      );
    }

    const dishMap = new Map(
      availableDishes.map((dish) => [dish.id, dish])
    );

    // Generate a unique order ID.

    const orderId = randomUUID();

    let totalInPaisa = 0;

    const preparedItems: (
      typeof orderItems.$inferInsert
    )[] = [];

    // Calculate all prices on the server.

    for (const item of requestedItems) {
      const dish = dishMap.get(item.menuItemId);

      if (!dish) {
        return orderError(
          "A selected dish is unavailable.",
          409
        );
      }

      const priceInPaisa = Math.round(
        Number(dish.price) * 100
      );

      if (
        !Number.isSafeInteger(priceInPaisa) ||
        priceInPaisa < 0
      ) {
        return orderError(
          "A selected dish has an invalid price.",
          500
        );
      }

      const subtotalInPaisa =
        priceInPaisa * item.quantity;

      totalInPaisa += subtotalInPaisa;

      preparedItems.push({
        orderId,
        menuItemId: dish.id,
        dishName: dish.name,
        unitPrice: (priceInPaisa / 100).toFixed(2),
        quantity: item.quantity,
        subtotal: (subtotalInPaisa / 100).toFixed(2),
      });
    }

    // Convert the final amount into PKR.

    const totalAmount = (
      totalInPaisa / 100
    ).toFixed(2);

    // Save the order and its items atomically.
    // Both inserts succeed together or roll back together.

    await db.batch([
      db.insert(orders).values({
        id: orderId,
        userId: session.user.id,
        customerName: session.user.name,
        customerEmail: session.user.email,
        totalAmount,
        status: "pending",
      }),

      db.insert(orderItems).values(preparedItems),
    ]);

    // Return the successful order.

    return Response.json(
      {
        success: true,
        message: "Your order has been placed successfully.",
        order: {
          id: orderId,
          totalAmount,
          status: "pending",
          totalItems: requestedItems.reduce(
            (total, item) => total + item.quantity,
            0
          ),
        },
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Order placement failed:", error);

    return orderError(
      "Unable to place your order. Please try again.",
      500
    );
  }
}

// ==========================================
// GET — CUSTOMER ORDER HISTORY
// ==========================================

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user) {
      return orderError("Please log in first.", 401);
    }

    if (session.user.role !== "user") {
      return orderError("Access denied.", 403);
    }

    // Retrieve only the logged-in customer's orders.

    const customerOrders = await db
      .select({
        id: orders.id,
        totalAmount: orders.totalAmount,
        status: orders.status,
        createdAt: orders.createdAt,
        completedAt: orders.completedAt,
      })
      .from(orders)
      .where(eq(orders.userId, session.user.id))
      .orderBy(desc(orders.createdAt));

    if (customerOrders.length === 0) {
      return Response.json({
        success: true,
        count: 0,
        orders: [],
      });
    }

    const customerOrderIds = customerOrders.map(
      (order) => order.id
    );

    // Retrieve dishes belonging to those orders.

    const customerOrderItems = await db
      .select({
        id: orderItems.id,
        orderId: orderItems.orderId,
        menuItemId: orderItems.menuItemId,
        dishName: orderItems.dishName,
        unitPrice: orderItems.unitPrice,
        quantity: orderItems.quantity,
        subtotal: orderItems.subtotal,
      })
      .from(orderItems)
      .where(
        inArray(
          orderItems.orderId,
          customerOrderIds
        )
      );

    // Attach the correct dishes to each order.

    const completeOrders = customerOrders.map(
      (order) => ({
        ...order,
        items: customerOrderItems.filter(
          (item) => item.orderId === order.id
        ),
      })
    );

    return Response.json({
      success: true,
      count: completeOrders.length,
      orders: completeOrders,
    });

  } catch (error) {
    console.error("Unable to retrieve orders:", error);

    return orderError(
      "Unable to retrieve your order history.",
      500
    );
  }
}