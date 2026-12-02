import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";
import { categories, menuItems } from "../src/lib/db/schema";

config({ path: ".env.local" });

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is missing. Check your .env.local file."
  );
}

const sql = neon(databaseUrl);
const db = drizzle({ client: sql });

const categoryData = [
  { name: "Starters", slug: "starters" },
  { name: "BBQ", slug: "bbq" },
  { name: "Main Course", slug: "main-course" },
  { name: "Rice", slug: "rice" },
  { name: "Drinks", slug: "drinks" },
  { name: "Desserts", slug: "desserts" },
];

const dishData = [
  {
    name: "Royal Chicken Karahi",
    categorySlug: "main-course",
    description:
      "Tender chicken cooked in rich tomato gravy with ginger, green chillies and aromatic Pakistani spices.",
    price: "1850.00",
    imageUrl:
      "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=900&q=85",
    isFeatured: true,
  },
  {
    name: "Flame-Grilled Chicken Tikka",
    categorySlug: "bbq",
    description:
      "Marinated chicken grilled over open flames and served with traditional spices.",
    price: "890.00",
    imageUrl:
      "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=900&q=85",
    isFeatured: true,
  },
  {
    name: "Signature Dum Biryani",
    categorySlug: "rice",
    description:
      "Fragrant basmati rice layered with chicken and carefully selected spices.",
    price: "750.00",
    imageUrl:
      "https://images.unsplash.com/photo-1563379091339-03246963d96c?w=900&q=85",
    isFeatured: true,
  },
  {
    name: "Smoky Seekh Kebab",
    categorySlug: "bbq",
    description:
      "Juicy minced meat kebabs seasoned with fresh herbs and grilled over charcoal.",
    price: "950.00",
    imageUrl:
      "https://images.unsplash.com/photo-1544025162-d76694265947?w=900&q=85",
    isFeatured: false,
  },
  {
    name: "Crispy Chicken Bites",
    categorySlug: "starters",
    description:
      "Golden crispy chicken bites with a signature house dipping sauce.",
    price: "690.00",
    imageUrl:
      "https://images.unsplash.com/photo-1562967914-608f82629710?w=900&q=85",
    isFeatured: false,
  },
  {
    name: "Chocolate Indulgence",
    categorySlug: "desserts",
    description:
      "Rich chocolate cake with a smooth chocolate finish.",
    price: "650.00",
    imageUrl:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=900&q=85",
    isFeatured: false,
  },
  {
    name: "Classic Chicken Burger",
    categorySlug: "main-course",
    description:
      "Grilled chicken fillet with fresh vegetables and creamy house sauce.",
    price: "850.00",
    imageUrl:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&q=85",
    isFeatured: false,
  },
  {
    name: "Mint Margarita",
    categorySlug: "drinks",
    description:
      "A refreshing blend of mint, lemon and sparkling soda.",
    price: "350.00",
    imageUrl:
      "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=900&q=85",
    isFeatured: false,
  },
  {
    name: "Classic Gulab Jamun",
    categorySlug: "desserts",
    description:
      "Soft traditional milk dumplings soaked in fragrant sugar syrup.",
    price: "450.00",
    imageUrl:
      "https://images.unsplash.com/photo-1605197384465-f7d0df9c6f7d?w=900&q=85",
    isFeatured: false,
  },
];

async function seedMenu() {
  console.log("Starting VELVET & FLAME menu seed...");

  const categoryIds = new Map<string, number>();

  // Insert categories without creating duplicates.
  for (const category of categoryData) {
    await db
      .insert(categories)
      .values(category)
      .onConflictDoNothing();

    const existing = await db
      .select()
      .from(categories)
      .where(eq(categories.slug, category.slug))
      .limit(1);

    if (existing.length === 0) {
      throw new Error(
        `Unable to find category: ${category.name}`
      );
    }

    categoryIds.set(category.slug, existing[0].id);

    console.log(`Category ready: ${category.name}`);
  }

  // Insert sample dishes if they do not already exist.
  for (const dish of dishData) {
    const categoryId = categoryIds.get(dish.categorySlug);

    if (!categoryId) {
      throw new Error(
        `Category not found: ${dish.categorySlug}`
      );
    }

    const existingDish = await db
      .select({ id: menuItems.id })
      .from(menuItems)
      .where(eq(menuItems.name, dish.name))
      .limit(1);

    if (existingDish.length > 0) {
      console.log(`Skipped existing dish: ${dish.name}`);
      continue;
    }

    await db.insert(menuItems).values({
      categoryId,
      name: dish.name,
      description: dish.description,
      price: dish.price,
      imageUrl: dish.imageUrl,
      isAvailable: true,
      isFeatured: dish.isFeatured,
    });

    console.log(`Added dish: ${dish.name}`);
  }

  console.log("Menu seed completed successfully!");
}

seedMenu().catch((error) => {
  console.error("Menu seed failed:", error);
  process.exitCode = 1;
});