import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, menuItems } from "@/lib/db/schema";
import { authorizeRequest } from "@/lib/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// ==========================================
// ERROR RESPONSE
// ==========================================

function menuError(message: string, status: number) {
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
// VALIDATE DISH ID
// ==========================================

function parseDishId(value: string) {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const id = Number(value);

  if (
    !Number.isSafeInteger(id) ||
    id <= 0 ||
    id > 2147483647
  ) {
    return null;
  }

  return id;
}

// ==========================================
// PATCH — UPDATE EXISTING DISH
// ==========================================

export async function PATCH(
  request: Request,
  context: RouteContext
) {
  try {
    // CHECK REQUEST ORIGIN

    if (!isTrustedRequest(request)) {
      return menuError(
        "Invalid request origin.",
        403
      );
    }

    // VERIFY ADMINISTRATOR ROLE

    const authorization = await authorizeRequest(
      request,
      ["admin"]
    );

    if (!authorization.authorized) {
      return authorization.response;
    }

    // VALIDATE DISH ID

    const { id: rawId } = await context.params;

    const id = parseDishId(rawId);

    if (id === null) {
      return menuError("Invalid dish ID.", 400);
    }

    // FIND EXISTING DISH

    const [existingDish] = await db
      .select()
      .from(menuItems)
      .where(eq(menuItems.id, id))
      .limit(1);

    if (!existingDish) {
      return menuError("Dish not found.", 404);
    }

    // READ REQUEST BODY

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return menuError(
        "Invalid request body.",
        400
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return menuError(
        "Invalid menu item data.",
        400
      );
    }

    const data = body as Record<string, unknown>;

    const updates: Partial<
      typeof menuItems.$inferInsert
    > = {};

    // ========================================
    // VALIDATE DISH NAME
    // ========================================

    if (data.name !== undefined) {
      if (typeof data.name !== "string") {
        return menuError("Invalid dish name.", 400);
      }

      const name = data.name.trim();

      if (name.length < 2 || name.length > 200) {
        return menuError(
          "Dish name must contain between 2 and 200 characters.",
          400
        );
      }

      updates.name = name;
    }

    // ========================================
    // VALIDATE DESCRIPTION
    // ========================================

    if (data.description !== undefined) {
      if (typeof data.description !== "string") {
        return menuError(
          "Invalid description.",
          400
        );
      }

      const description = data.description.trim();

      if (
        description.length < 5 ||
        description.length > 2000
      ) {
        return menuError(
          "Description must contain between 5 and 2000 characters.",
          400
        );
      }

      updates.description = description;
    }

    // ========================================
    // VALIDATE PRICE
    // ========================================

    if (data.price !== undefined) {
      const rawPrice =
        typeof data.price === "string"
          ? data.price.trim()
          : typeof data.price === "number"
            ? String(data.price)
            : "";

      if (!/^\d{1,8}(\.\d{1,2})?$/.test(rawPrice)) {
        return menuError(
          "Enter a valid price.",
          400
        );
      }

      const price = Number(rawPrice);

      if (
        !Number.isFinite(price) ||
        price <= 0 ||
        price > 99999999.99
      ) {
        return menuError(
          "Price is outside the allowed range.",
          400
        );
      }

      updates.price = price.toFixed(2);
    }

    // ========================================
    // VALIDATE CATEGORY
    // ========================================

    if (data.categoryId !== undefined) {
      const categoryId = data.categoryId;

      if (
        typeof categoryId !== "number" ||
        !Number.isInteger(categoryId) ||
        categoryId <= 0 ||
        categoryId > 2147483647
      ) {
        return menuError(
          "Invalid category.",
          400
        );
      }

      const [existingCategory] = await db
        .select({
          id: categories.id,
        })
        .from(categories)
        .where(eq(categories.id, categoryId))
        .limit(1);

      if (!existingCategory) {
        return menuError(
          "Selected category does not exist.",
          400
        );
      }

      updates.categoryId = categoryId;
    }

    // ========================================
    // VALIDATE IMAGE URL
    // ========================================

    if (data.imageUrl !== undefined) {
      if (
        data.imageUrl === null ||
        data.imageUrl === ""
      ) {
        updates.imageUrl = null;

      } else if (
        typeof data.imageUrl !== "string"
      ) {
        return menuError(
          "Invalid image URL.",
          400
        );

      } else {
        const rawImageUrl = data.imageUrl.trim();

        if (!rawImageUrl) {
          updates.imageUrl = null;

        } else {
          if (rawImageUrl.length > 2048) {
            return menuError(
              "Image URL is too long.",
              400
            );
          }

          try {
            const parsedUrl = new URL(rawImageUrl);

            if (
              parsedUrl.protocol !== "https:" ||
              parsedUrl.username ||
              parsedUrl.password
            ) {
              return menuError(
                "Image URL must use HTTPS.",
                400
              );
            }

            updates.imageUrl = parsedUrl.toString();

          } catch {
            return menuError(
              "Invalid image URL.",
              400
            );
          }
        }
      }
    }

    // ========================================
    // UPDATE AVAILABILITY
    // ========================================

    if (data.isAvailable !== undefined) {
      if (
        typeof data.isAvailable !== "boolean"
      ) {
        return menuError(
          "Invalid availability value.",
          400
        );
      }

      updates.isAvailable = data.isAvailable;
    }

    // ========================================
    // UPDATE FEATURED STATUS
    // ========================================

    if (data.isFeatured !== undefined) {
      if (
        typeof data.isFeatured !== "boolean"
      ) {
        return menuError(
          "Invalid featured status.",
          400
        );
      }

      updates.isFeatured = data.isFeatured;
    }

    // CHECK WHETHER CHANGES WERE PROVIDED

    if (Object.keys(updates).length === 0) {
      return menuError(
        "No changes were provided.",
        400
      );
    }

    updates.updatedAt = new Date();

    // SAVE CHANGES TO NEON

    const [updatedDish] = await db
      .update(menuItems)
      .set(updates)
      .where(eq(menuItems.id, id))
      .returning();

    if (!updatedDish) {
      return menuError("Dish not found.", 404);
    }

    return Response.json({
      success: true,
      message: "Menu item updated successfully.",
      dish: updatedDish,
    });

  } catch (error) {
    console.error(
      "Menu item update failed:",
      error
    );

    return menuError(
      "Unable to update menu item.",
      500
    );
  }
}

// ==========================================
// DELETE — REMOVE EXISTING DISH
// ==========================================

export async function DELETE(
  request: Request,
  context: RouteContext
) {
  try {
    // CHECK REQUEST ORIGIN

    if (!isTrustedRequest(request)) {
      return menuError(
        "Invalid request origin.",
        403
      );
    }

    // VERIFY ADMINISTRATOR ROLE

    const authorization = await authorizeRequest(
      request,
      ["admin"]
    );

    if (!authorization.authorized) {
      return authorization.response;
    }

    // VALIDATE DISH ID

    const { id: rawId } = await context.params;

    const id = parseDishId(rawId);

    if (id === null) {
      return menuError(
        "Invalid dish ID.",
        400
      );
    }

    // DELETE MENU ITEM

    const [deletedDish] = await db
      .delete(menuItems)
      .where(eq(menuItems.id, id))
      .returning({
        id: menuItems.id,
        name: menuItems.name,
      });

    if (!deletedDish) {
      return menuError(
        "Dish not found.",
        404
      );
    }

    return Response.json({
      success: true,
      message: "Menu item deleted successfully.",
      dish: deletedDish,
    });

  } catch (error) {
    console.error(
      "Menu item deletion failed:",
      error
    );

    return menuError(
      "Unable to delete menu item.",
      500
    );
  }
}