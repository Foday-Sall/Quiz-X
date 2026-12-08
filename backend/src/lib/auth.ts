import { betterAuth } from "better-auth";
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
  emailAndPassword: {
    enabled: true,
    // Wire this to a real mailer (nodemailer or Resend) before launch.
    sendResetPassword: async ({ user, url }) => {
      console.info(`[password-reset] ${user.email}: ${url}`);
    },
  },
  socialProviders: google ? { google } : {},
});
