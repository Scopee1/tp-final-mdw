import { Router } from "express";
import {
  createHealthInsurance,
  deleteHealthInsurance,
  getHealthInsuranceById,
  listHealthInsurances,
  updateHealthInsurance,
} from "../controllers/healthInsurances.controller.js";
import { authMiddleware, optionalAuth, requireRole } from "../middlewares/auth.middleware.js";
import { validateBody, validateQuery } from "../middlewares/validate.js";
import { deleteQuerySchema } from "../schemas/common.schema.js";
import {
  createHealthInsuranceSchema,
  listHealthInsurancesSchema,
  updateHealthInsuranceSchema,
} from "../schemas/healthInsurance.schema.js";

const router = Router();

const onlyAdmin = [authMiddleware, requireRole("admin")];

// Lectura publica (cartilla). optionalAuth: el admin ademas ve las dadas de baja.
router.get("/", optionalAuth, validateQuery(listHealthInsurancesSchema), listHealthInsurances);
router.get("/:id", optionalAuth, getHealthInsuranceById);
router.post("/", onlyAdmin, validateBody(createHealthInsuranceSchema), createHealthInsurance);
router.put("/:id", onlyAdmin, validateBody(updateHealthInsuranceSchema), updateHealthInsurance);
router.patch("/:id", onlyAdmin, validateBody(updateHealthInsuranceSchema), updateHealthInsurance);
router.delete("/:id", onlyAdmin, validateQuery(deleteQuerySchema), deleteHealthInsurance);

export default router;
