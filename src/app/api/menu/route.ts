import { NextResponse } from "next/server";
import { eq, asc } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, menuItems } from "@/lib/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const dishes = await db
      .select({
        id: menuItems.id,
        name: menuItems.name,
        description: menuItems.description,
        price: menuItems.price,
        image: menuItems.imageUrl,
        featured: menuItems.isFeatured,
        category: categories.name,
      })
      .from(menuItems)
      .innerJoin(
        categories,
        eq(menuItems.categoryId, categories.id)
      )
      .where(eq(menuItems.isAvailable, true))
      .orderBy(asc(menuItems.id));

    return NextResponse.json({
      success: true,
      count: dishes.length,
      dishes,
    });
  } catch (error) {
    console.error("Failed to fetch menu:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load restaurant menu.",
      },
      { status: 500 }
    );
  }
}