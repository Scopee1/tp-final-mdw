import { getErrorBody, type ApiError } from "../../shared/api/errors";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email o contraseña incorrectos",
  USER_ALREADY_EXISTS: "Ya existe una cuenta con ese email",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Ya existe una cuenta con ese email",
  PASSWORD_TOO_SHORT: "La contraseña es demasiado corta",
  INVALID_EMAIL: "El email no es válido",
  BANNED_USER: "Tu cuenta está suspendida",
};

const FALLBACK_MESSAGE = "No pudimos completar la operación. Intentá de nuevo.";

export function getAuthErrorMessage(error: ApiError): string {
  const { code } = getErrorBody(error);
  return (code && AUTH_ERROR_MESSAGES[code]) || FALLBACK_MESSAGE;
}
