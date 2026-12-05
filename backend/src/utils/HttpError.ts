export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }

  static badRequest(message = "Datos inválidos", details?: unknown) {
    return new HttpError(400, message, details);
  }

  static unauthorized(message = "Debés iniciar sesión") {
    return new HttpError(401, message);
  }

  static forbidden(message = "No tenés permisos para realizar esta acción") {
    return new HttpError(403, message);
  }

  static notFound(message = "Recurso inexistente") {
    return new HttpError(404, message);
  }

  static conflict(message: string) {
    return new HttpError(409, message);
  }
}
