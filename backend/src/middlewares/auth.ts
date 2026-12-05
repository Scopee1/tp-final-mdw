import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../auth/auth.js";
import { ROLES, type Role } from "../auth/roles.js";
import { HttpError } from "../utils/HttpError.js";

async function loadSession(req: Request): Promise<void> {
  const result = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (result) {
    req.user = result.user;
    req.session = result.session;
  }
}

export async function attachSession(req: Request, _res: Response, next: NextFunction): Promise<void> {
  await loadSession(req);
  next();
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  await loadSession(req);

  if (!req.user) {
    throw HttpError.unauthorized();
  }

  next();
}

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw HttpError.unauthorized();
    }

    if (!allowedRoles.includes(req.user.role as Role)) {
      throw HttpError.forbidden();
    }

    next();
  };
}

export function isAdmin(req: Request): boolean {
  return req.user?.role === ROLES.admin;
}
