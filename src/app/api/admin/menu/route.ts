import { asc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, menuItems } from "@/lib/db/schema";
import { authorizeRequest } from "@/lib/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
// GET — RETRIEVE ALL MENU ITEMS
// ==========================================

export async function GET(request: Request) {
  try {
    const authorization = await authorizeRequest(
      request,
      ["admin"]
    );

    if (!authorization.authorized) {
      return authorization.response;
    }

    const dishes = await db
      .select({
        id: menuItems.id,
        name: menuItems.name,
        description: menuItems.description,
        price: menuItems.price,
        imageUrl: menuItems.imageUrl,
        categoryId: menuItems.categoryId,
        category: categories.name,
        isAvailable: menuItems.isAvailable,
        isFeatured: menuItems.isFeatured,
        createdAt: menuItems.createdAt,
        updatedAt: menuItems.updatedAt,
      })
      .from(menuItems)
      .innerJoin(
        categories,
        eq(menuItems.categoryId, categories.id)
      )
      .orderBy(asc(menuItems.id));

    const allCategories = await db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
      })
      .from(categories)
      .orderBy(asc(categories.name));

    return Response.json(
      {
        success: true,
        count: dishes.length,
        dishes,
        categories: allCategories,
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );

  } catch (error) {
    console.error("Admin menu retrieval failed:", error);

    return menuError(
      "Unable to retrieve menu items.",
      500
    );
  }
}

// ==========================================
// POST — CREATE A NEW MENU ITEM
// ==========================================

export async function POST(request: Request) {
  try {
    // VALIDATE REQUEST ORIGIN

    if (!isTrustedRequest(request)) {
      return menuError("Invalid request origin.", 403);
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
      return menuError("Invalid request body.", 400);
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return menuError("Invalid menu item data.", 400);
    }

    const data = body as Record<string, unknown>;

    // VALIDATE DISH NAME

    const name =
      typeof data.name === "string"
        ? data.name.trim()
        : "";

    if (name.length < 2 || name.length > 200) {
      return menuError(
        "Dish name must contain between 2 and 200 characters.",
        400
      );
    }

    // VALIDATE DESCRIPTION

    const description =
      typeof data.description === "string"
        ? data.description.trim()
        : "";

    if (
      description.length < 5 ||
      description.length > 2000
    ) {
      return menuError(
        "Description must contain between 5 and 2000 characters.",
        400
      );
    }

    // VALIDATE PRICE

    const rawPrice =
      typeof data.price === "string"
        ? data.price.trim()
        : typeof data.price === "number"
          ? String(data.price)
          : "";

    if (!/^\d{1,8}(\.\d{1,2})?$/.test(rawPrice)) {
      return menuError(
        "Enter a valid price with up to two decimal places.",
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
        "Price must be greater than zero and within the allowed limit.",
        400
      );
    }

    // VALIDATE CATEGORY

    const categoryId = data.categoryId;

    if (
      typeof categoryId !== "number" ||
      !Number.isInteger(categoryId) ||
      categoryId <= 0 ||
      categoryId > 2147483647
    ) {
      return menuError(
        "Please select a valid category.",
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
        "The selected category does not exist.",
        400
      );
    }

    // VALIDATE IMAGE URL

    let imageUrl: string | null = null;

    if (
      data.imageUrl !== undefined &&
      data.imageUrl !== null &&
      typeof data.imageUrl !== "string"
    ) {
      return menuError("Invalid image URL.", 400);
    }

    if (
      typeof data.imageUrl === "string" &&
      data.imageUrl.trim() !== ""
    ) {
      const rawImageUrl = data.imageUrl.trim();

      if (rawImageUrl.length > 2048) {
        return menuError("Image URL is too long.", 400);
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

        imageUrl = parsedUrl.toString();

      } catch {
        return menuError(
          "Please enter a valid image URL.",
          400
        );
      }
    }

    // VALIDATE AVAILABILITY

    if (
      data.isAvailable !== undefined &&
      typeof data.isAvailable !== "boolean"
    ) {
      return menuError(
        "Invalid availability value.",
        400
      );
    }

    // VALIDATE FEATURED STATUS

    if (
      data.isFeatured !== undefined &&
      typeof data.isFeatured !== "boolean"
    ) {
      return menuError(
        "Invalid featured status.",
        400
      );
    }

    // CREATE MENU ITEM IN NEON

    const [newDish] = await db
      .insert(menuItems)
      .values({
        name,
        description,
        price: price.toFixed(2),
        categoryId,
        imageUrl,

        isAvailable:
          typeof data.isAvailable === "boolean"
            ? data.isAvailable
            : true,

        isFeatured:
          typeof data.isFeatured === "boolean"
            ? data.isFeatured
            : false,
      })
      .returning();

    return Response.json(
      {
        success: true,
        message: "Menu item created successfully.",
        dish: newDish,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Menu item creation failed:", error);

    return menuError(
      "Unable to create the menu item.",
      500
    );
  }
}