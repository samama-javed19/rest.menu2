import { sql } from "drizzle-orm";

import {
  pgTable,
  pgEnum,
  serial,
  integer,
  varchar,
  text,
  numeric,
  boolean,
  timestamp,
  uniqueIndex,
  index,
  check,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth-schema";

// ==========================================
// CATEGORIES TABLE
// ==========================================

export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),

    name: varchar("name", {
      length: 100,
    }).notNull(),

    slug: varchar("slug", {
      length: 120,
    }).notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("categories_slug_unique").on(table.slug),
  ]
);

// ==========================================
// MENU ITEMS TABLE
// ==========================================

export const menuItems = pgTable("menu_items", {
  id: serial("id").primaryKey(),

  categoryId: integer("category_id")
    .notNull()
    .references(() => categories.id, {
      onDelete: "restrict",
    }),

  name: varchar("name", {
    length: 200,
  }).notNull(),

  description: text("description").notNull(),

  price: numeric("price", {
    precision: 10,
    scale: 2,
  }).notNull(),

  imageUrl: text("image_url"),

  isAvailable: boolean("is_available")
    .default(true)
    .notNull(),

  isFeatured: boolean("is_featured")
    .default(false)
    .notNull(),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
});

// ==========================================
// ORDER STATUS
// ==========================================

export const orderStatus = pgEnum("order_status", [
  "pending",
  "completed",
]);

// ==========================================
// ORDERS TABLE
// ==========================================

export const orders = pgTable(
  "orders",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    userId: text("user_id").references(() => user.id, {
      onDelete: "set null",
    }),

    customerName: text("customer_name").notNull(),

    customerEmail: text("customer_email").notNull(),

    totalAmount: numeric("total_amount", {
      precision: 14,
      scale: 2,
    }).notNull(),

    status: orderStatus("status")
      .default("pending")
      .notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    completedAt: timestamp("completed_at", {
      withTimezone: true,
    }),
  },
  (table) => [
    index("orders_user_id_idx").on(table.userId),

    index("orders_status_idx").on(table.status),

    index("orders_created_at_idx").on(table.createdAt),

    check(
      "orders_total_amount_check",
      sql`${table.totalAmount} >= 0`
    ),
  ]
);

// ==========================================
// ORDER ITEMS TABLE
// ==========================================

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),

    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, {
        onDelete: "cascade",
      }),

    menuItemId: integer("menu_item_id").references(
      () => menuItems.id,
      {
        onDelete: "set null",
      }
    ),

    dishName: text("dish_name").notNull(),

    unitPrice: numeric("unit_price", {
      precision: 10,
      scale: 2,
    }).notNull(),

    quantity: integer("quantity").notNull(),

    subtotal: numeric("subtotal", {
      precision: 14,
      scale: 2,
    }).notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("order_items_order_id_idx").on(table.orderId),

    index("order_items_menu_item_id_idx").on(
      table.menuItemId
    ),

    check(
      "order_items_quantity_check",
      sql`${table.quantity} >= 1 AND ${table.quantity} <= 99`
    ),

    check(
      "order_items_unit_price_check",
      sql`${table.unitPrice} >= 0`
    ),

    check(
      "order_items_subtotal_check",
      sql`${table.subtotal} = ${table.unitPrice} * ${table.quantity}`
    ),
  ]
);

// ==========================================
// TYPESCRIPT TYPES
// ==========================================

export type Category = typeof categories.$inferSelect;

export type MenuItem = typeof menuItems.$inferSelect;

export type Order = typeof orders.$inferSelect;

export type OrderItem = typeof orderItems.$inferSelect;

export type NewOrder = typeof orders.$inferInsert;

export type NewOrderItem = typeof orderItems.$inferInsert;