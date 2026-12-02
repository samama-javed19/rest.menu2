import { config } from "dotenv";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";

config({ path: ".env.local" });

export const auth = betterAuth({
  emailAndPassword: {
    enabled: true,
  },

  plugins: [
    admin({
      defaultRole: "user",
    }),
  ],
});