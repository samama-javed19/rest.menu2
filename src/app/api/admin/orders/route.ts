import { desc, inArray } from "drizzle-orm";

import { db } from "@/lib/db";
import { orders, orderItems } from "@/lib/db/schema";
import { authorizeRequest } from "@/lib/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
// GET ALL CUSTOMER ORDERS
// ==========================================

export async function GET(request: Request) {
  try {
    // VERIFY ADMINISTRATOR OR WAITER ROLE

    const authorization = await authorizeRequest(
      request,
      ["admin", "waiter"]
    );

    if (!authorization.authorized) {
      return authorization.response;
    }

    // RETRIEVE ALL ORDERS

    const allOrders = await db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt));

    // RETURN EMPTY RESPONSE IF NO ORDERS EXIST

    if (allOrders.length === 0) {
      return Response.json(
        {
          success: true,
          count: 0,
          statistics: {
            total: 0,
            pending: 0,
            completed: 0,
            completedRevenue: "0.00",
          },
          orders: [],
        },
        {
          headers: {
            "Cache-Control": "private, no-store",
          },
        }
      );
    }

    // RETRIEVE ALL ORDER IDS

    const orderIds = allOrders.map(
      (order) => order.id
    );

    // RETRIEVE ORDER ITEMS

    const allOrderItems = await db
      .select()
      .from(orderItems)
      .where(
        inArray(orderItems.orderId, orderIds)
      );

    // GROUP ITEMS BY ORDER ID

    const itemsByOrder = new Map<
      string,
      typeof allOrderItems
    >();

    for (const item of allOrderItems) {
      const existingItems =
        itemsByOrder.get(item.orderId) || [];

      existingItems.push(item);

      itemsByOrder.set(
        item.orderId,
        existingItems
      );
    }

    // COMBINE ORDERS WITH THEIR DISHES

    const isAdmin =
      authorization.user.role === "admin";

    const completeOrders = allOrders.map(
      (order) => {
        const items =
          itemsByOrder.get(order.id) || [];

        return {
          id: order.id,
          customerName: order.customerName,

          // Only administrators need customer email.

          ...(isAdmin
            ? {
                customerEmail: order.customerEmail,
              }
            : {}),

          totalAmount: order.totalAmount,
          status: order.status,
          createdAt: order.createdAt,
          completedAt: order.completedAt,

          totalItems: items.reduce(
            (total, item) =>
              total + item.quantity,
            0
          ),

          items: items.map((item) => ({
            id: item.id,
            menuItemId: item.menuItemId,
            dishName: item.dishName,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            subtotal: item.subtotal,
          })),
        };
      }
    );

    // CALCULATE ORDER STATISTICS

    const pendingOrders = allOrders.filter(
      (order) => order.status === "pending"
    );

    const completedOrders = allOrders.filter(
      (order) => order.status === "completed"
    );

    const completedRevenue =
      completedOrders.reduce(
        (total, order) =>
          total +
          Math.round(
            Number(order.totalAmount) * 100
          ),
        0
      ) / 100;

    // RETURN ORDER MANAGEMENT DATA

    return Response.json(
      {
        success: true,

        count: completeOrders.length,

        statistics: {
          total: allOrders.length,

          pending: pendingOrders.length,

          completed: completedOrders.length,

          ...(isAdmin
            ? {
                completedRevenue:
                  completedRevenue.toFixed(2),
              }
            : {}),
        },

        orders: completeOrders,
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );

  } catch (error) {
    console.error(
      "Order management retrieval failed:",
      error
    );

    return orderError(
      "Unable to retrieve customer orders.",
      500
    );
  }
}