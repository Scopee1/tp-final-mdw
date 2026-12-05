import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { requireEnv } from "./require-env.js";

const MIN_PASSWORD_LENGTH = 8;

// Better Auth usa el driver nativo; pasar `client` habilita transacciones (Atlas es replica set).
const client = new MongoClient(requireEnv("MONGODB_URI"));

export const auth = betterAuth({
  // La URL del FRONT: /api llega al back a traves del proxy de Vite o del rewrite de Render.
  baseURL: requireEnv("BETTER_AUTH_URL"),
  secret: requireEnv("BETTER_AUTH_SECRET"),
  database: mongodbAdapter(client.db(), { client }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
  },
  // admin(): agrega user.role ("user" por defecto) y los endpoints /api/auth/admin/*.
  plugins: [admin({ defaultRole: "user", adminRoles: ["admin"] })],
});

export async function closeAuthClient(): Promise<void> {
  await client.close();
}
