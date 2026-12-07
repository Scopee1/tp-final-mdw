import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin } from "better-auth/plugins";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { MongoClient } from "mongodb";
import { requireEnv } from "./require-env.js";

const MIN_PASSWORD_LENGTH = 8;

// Better Auth usa el driver nativo; pasar `client` habilita transacciones (Atlas es replica set).
const client = new MongoClient(requireEnv("MONGODB_URI"));

// Login con Google: opcional. Sin las dos variables el resto de la autenticacion funciona igual
// y el boton de Google responde con un error controlado.
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
const google =
  googleClientId && googleClientSecret
    ? { clientId: googleClientId, clientSecret: googleClientSecret, prompt: "select_account" as const }
    : undefined;

export const auth = betterAuth({
  // La URL del FRONT: /api llega al back a traves del proxy de Vite o del rewrite de Render.
  baseURL: requireEnv("BETTER_AUTH_URL"),
  secret: requireEnv("BETTER_AUTH_SECRET"),
  database: mongodbAdapter(client.db(), { client }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
  },
  // Callback de Google: <BETTER_AUTH_URL>/api/auth/callback/google (la URL del front, por el proxy).
  // Las cuentas nuevas reciben el rol "user" (defaultRole del plugin admin).
  socialProviders: google ? { google } : {},
  // Si alguien registrado con email y contraseña entra con Google usando el mismo email, se unen
  // las cuentas en vez de fallar. Es seguro porque Google solo entrega emails verificados.
  account: {
    accountLinking: { trustedProviders: ["google"] },
  },
  // En Render el pedido llega a traves de proxies: la IP real del cliente viene en x-forwarded-for.
  // Sin esto el rate limit de login seria un unico contador compartido por todos los usuarios.
  advanced: {
    ipAddress: { ipAddressHeaders: ["x-forwarded-for"] },
  },
  // El panel de usuarios no deja cambiarse el rol a uno mismo, pero la regla va tambien aca: si el
  // unico admin se quita el rol, nadie podria volver a entrar al panel.
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/admin/set-role") return;
      const session = await getSessionFromCtx(ctx);
      if (session && ctx.body?.userId === session.user.id) {
        throw new APIError("BAD_REQUEST", { message: "No podés cambiar tu propio rol" });
      }
    }),
  },
  // admin(): agrega user.role ("user" por defecto) y los endpoints /api/auth/admin/*
  // (listar usuarios, cambiar roles, listar y revocar sesiones) que usa el panel de usuarios.
  plugins: [admin({ defaultRole: "user", adminRoles: ["admin"] })],
});

export async function closeAuthClient(): Promise<void> {
  await client.close();
}
