import { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth.js";
import { sendError } from "../lib/http-error.js";
import { UserRole } from "../types/auth.types.js";

async function readSessionUser(req: Request) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  return session?.user;
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await readSessionUser(req);

    if (!user) {
      sendError(res, 401, "Sesión requerida");
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("[auth] error reading session:", error);
    sendError(res, 500, "No se pudo verificar la sesión");
  }
}

// Para rutas publicas que muestran mas datos si el que consulta es admin (ej. obras sociales inactivas).
export async function optionalAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    req.user = await readSessionUser(req);
    next();
  } catch (error) {
    console.error("[auth] error reading session:", error);
    sendError(res, 500, "No se pudo verificar la sesión");
  }
}

// Siempre despues de authMiddleware: asume que req.user ya esta seteado.
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 401, "Sesión requerida");
      return;
    }

    if (!allowedRoles.includes(req.user.role as UserRole)) {
      sendError(res, 403, "No tenés permisos para realizar esta acción");
      return;
    }

    next();
  };
}

export function isAdmin(req: Request): boolean {
  return req.user?.role === "admin";
}
