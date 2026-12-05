import "dotenv/config";

const email = process.env.ADMIN_EMAIL?.toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME ?? "Administrador";

if (!email || !password) {
  console.error("ADMIN_EMAIL and ADMIN_PASSWORD are required");
  process.exit(1);
}

const { auth, authClient } = await import("../src/auth/auth.js");
const { ROLES } = await import("../src/auth/roles.js");

try {
  await authClient.connect();
  await auth.$context;
  const users = authClient.db().collection("user");
  const existing = await users.findOne({ email });

  if (!existing) {
    await auth.api.signUpEmail({ body: { email, password, name } });
  }

  await users.updateOne({ email }, { $set: { role: ROLES.admin } });
  console.log(`Admin ready: ${email}${existing ? " (existing user promoted)" : " (created)"}`);
} catch (error) {
  console.error("Could not create admin:", error);
  process.exitCode = 1;
}

// Better Auth keeps creating its indexes in the background, so closing the client here would make them fail noisily.
process.exit();
