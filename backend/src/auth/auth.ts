import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { env, isProduction } from "../config/env.js";
import { ROLES } from "./roles.js";

const MIN_PASSWORD_LENGTH = 8;
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7;

export const authClient = new MongoClient(env.MONGODB_URI);
const database = authClient.db();

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.FRONTEND_URL],
  database: mongodbAdapter(database, { client: authClient }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
  },
  session: {
    expiresIn: SESSION_DURATION_SECONDS,
  },
  plugins: [
    admin({
      defaultRole: ROLES.user,
      adminRoles: [ROLES.admin],
    }),
  ],
  advanced: {
    defaultCookieAttributes: isProduction
      ? { sameSite: "none", secure: true, httpOnly: true }
      : { sameSite: "lax", httpOnly: true },
  },
});

export type AuthSession = typeof auth.$Infer.Session;
