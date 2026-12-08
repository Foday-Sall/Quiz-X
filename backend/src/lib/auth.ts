import { betterAuth } from "better-auth";
import { bearer } from "better-auth/plugins";
import { sendMail } from "./mail.js";
import { pool } from "../db/client.js";
import { env } from "../config/env.js";

// Google sign-in is enabled only when both credentials are set.
const google =
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET }
    : undefined;

export const auth = betterAuth({
  baseURL: env.APP_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: pool,
  trustedOrigins: [env.FRONTEND_URL],
  // Lets the React app send the session as "Authorization: Bearer <token>".
  plugins: [
    bearer(),
  ],
  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url }) => {
      void sendMail(user.email, "Reset your Quiz X password", `Reset link: ${url}`);
    },
  },
  socialProviders: google ? { google } : {},
});
