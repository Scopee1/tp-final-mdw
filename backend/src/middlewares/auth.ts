import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../auth/auth.js";
import type { Role } from "../auth/roles.js";
import { HttpError } from "../utils/HttpError.js";

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const result = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });

  if (!result) {
    throw HttpError.unauthorized();
  }

  req.user = result.user;
  req.session = result.session;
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
