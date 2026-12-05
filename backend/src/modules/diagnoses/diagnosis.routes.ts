import { type Request, type Response, Router } from "express";
import { z } from "zod";
import { ROLES } from "../../auth/roles.js";
import { requireAuth, requireRole } from "../../middlewares/auth.js";
import { escapeRegex } from "../../utils/escapeRegex.js";
import { DiagnosisModel } from "./diagnosis.model.js";

const MAX_RESULTS = 30;

const searchQuerySchema = z.object({ search: z.string().trim().max(80).optional() });

async function list(req: Request, res: Response): Promise<void> {
  const { search } = searchQuerySchema.parse(req.query);
  const pattern = search ? { $regex: escapeRegex(search), $options: "i" } : undefined;
  const filter = pattern ? { $or: [{ code: pattern }, { name: pattern }, { category: pattern }] } : {};
  res.json(await DiagnosisModel.find(filter).sort({ code: 1 }).limit(MAX_RESULTS));
}

export const diagnosisRouter = Router();

diagnosisRouter.get("/", requireAuth, requireRole(ROLES.admin), list);
