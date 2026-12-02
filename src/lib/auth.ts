import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { admin as adminPlugin } from "better-auth/plugins";

import { createAccessControl } from "better-auth/plugins/access";

import {
  defaultStatements,
  adminAc,
} from "better-auth/plugins/admin/access";

import { db } from "@/lib/db";
import * as authSchema from "@/lib/db/auth-schema";

// ==========================================
// PERMISSION DEFINITIONS
// ==========================================

const statements = {
  ...defaultStatements,

  menu: ["create", "read", "update", "delete"],

  order: ["create", "readOwn", "readAll", "complete"],

} as const;

export const ac = createAccessControl(statements);

// ==========================================
// CUSTOMER ROLE
// ==========================================

export const customerRole = ac.newRole({
  menu: ["read"],

  order: ["create", "readOwn"],
});

// ==========================================
// ADMINISTRATOR ROLE
// ==========================================

export const administratorRole = ac.newRole({
  ...adminAc.statements,

  menu: ["create", "read", "update", "delete"],

  order: ["readAll", "complete"],
});

// ==========================================
// WAITER ROLE
// ==========================================

export const waiterRole = ac.newRole({
  menu: ["read"],

  order: ["readAll", "complete"],
});

// ==========================================
// BETTER AUTH CONFIGURATION
// ==========================================

export const auth = betterAuth({

  secret: process.env.BETTER_AUTH_SECRET,

  baseURL: process.env.BETTER_AUTH_URL,

  database: drizzleAdapter(db, {
    provider: "pg",
    schema: authSchema,
  }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },

  plugins: [
    adminPlugin({
      ac,

      defaultRole: "user",

      adminRoles: ["admin"],

      roles: {
        user: customerRole,
        admin: administratorRole,
        waiter: waiterRole,
      },
    }),
  ],

});

// ==========================================
// AUTHENTICATION TYPES
// ==========================================

export type Session = typeof auth.$Infer.Session;

export type UserRole = "user" | "admin" | "waiter";