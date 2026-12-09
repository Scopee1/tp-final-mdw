const AUTH_ERROR_MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email o contraseña incorrectos",
  USER_ALREADY_EXISTS: "Ya existe una cuenta con ese email",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Ya existe una cuenta con ese email",
  PASSWORD_TOO_SHORT: "La contraseña es demasiado corta",
  PASSWORD_TOO_LONG: "La contraseña es demasiado larga",
  INVALID_EMAIL: "El email no es válido",
  TOO_MANY_REQUESTS: "Demasiados intentos, probá de nuevo en un rato",
};

export function translateAuthError(
  error: { code?: string; message?: string; status?: number } | null | undefined,
): string {
  if (!error) return "Ocurrió un error inesperado";
  // El rate limit de Better Auth (activo en produccion) responde 429 sin code, solo con un mensaje en ingles.
  if (error.status === 429) return AUTH_ERROR_MESSAGES.TOO_MANY_REQUESTS;
  return (
    (error.code && AUTH_ERROR_MESSAGES[error.code]) ||
    error.message ||
    "Ocurrió un error inesperado"
  );
}
