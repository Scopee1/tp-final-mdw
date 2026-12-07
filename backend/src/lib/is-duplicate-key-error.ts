// Mongo tira el codigo 11000 cuando se viola un indice unique (ej: DNI o nombre de obra social repetido).
// Lo usa handleKnownError (lib/http-error.ts) para responder 409.
export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === 11000
  );
}
