import { Router } from "express";
import {
  addEvolution,
  createPatient,
  deletePatient,
  getPatientById,
  listPatients,
  updatePatient,
} from "../controllers/patients.controller.js";
import { authMiddleware, requireRole } from "../middlewares/auth.middleware.js";
import { validateBody, validateQuery } from "../middlewares/validate.js";
import { deleteQuerySchema } from "../schemas/common.schema.js";
import {
  createEvolutionSchema,
  createPatientSchema,
  listPatientsSchema,
  updatePatientSchema,
} from "../schemas/patient.schema.js";

const router = Router();

// Datos clinicos: todo el recurso es solo para el admin.
router.use(authMiddleware, requireRole("admin"));

router.get("/", validateQuery(listPatientsSchema), listPatients);
router.get("/:id", getPatientById);
router.post("/", validateBody(createPatientSchema), createPatient);
router.put("/:id", validateBody(updatePatientSchema), updatePatient);
router.patch("/:id", validateBody(updatePatientSchema), updatePatient);
router.delete("/:id", validateQuery(deleteQuerySchema), deletePatient);
router.post("/:id/evolutions", validateBody(createEvolutionSchema), addEvolution);

export default router;
