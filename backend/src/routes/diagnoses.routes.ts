import { Router } from "express";
import { listDiagnoses } from "../controllers/diagnoses.controller.js";
import { authMiddleware, requireRole } from "../middlewares/auth.middleware.js";
import { validateQuery } from "../middlewares/validate.js";
import { listDiagnosesSchema } from "../schemas/diagnosis.schema.js";

const router = Router();

router.get("/", authMiddleware, requireRole("admin"), validateQuery(listDiagnosesSchema), listDiagnoses);

export default router;
