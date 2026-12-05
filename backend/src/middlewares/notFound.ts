import type { Request, Response } from "express";

export function notFound(req: Request, res: Response): void {
  res.status(404).json({ message: `Ruta inexistente: ${req.method} ${req.originalUrl}` });
}
