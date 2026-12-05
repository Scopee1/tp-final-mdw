import { Router } from "express";
import {
  createAppointment,
  deleteAppointment,
  getAppointmentById,
  getAvailability,
  listAppointments,
  updateAppointment,
} from "../controllers/appointments.controller.js";
import { authMiddleware, requireRole } from "../middlewares/auth.middleware.js";
import { validateBody, validateQuery } from "../middlewares/validate.js";
import { deleteQuerySchema } from "../schemas/common.schema.js";
import {
  availabilitySchema,
  createAppointmentSchema,
  listAppointmentsSchema,
  updateAppointmentSchema,
} from "../schemas/appointment.schema.js";

const router = Router();

const onlyAdmin = [authMiddleware, requireRole("admin")];

// Publico: franjas libres/ocupadas, sin datos de pacientes. Va antes de /:id.
router.get("/availability", validateQuery(availabilitySchema), getAvailability);
router.get("/", onlyAdmin, validateQuery(listAppointmentsSchema), listAppointments);
router.get("/:id", onlyAdmin, getAppointmentById);
router.post("/", onlyAdmin, validateBody(createAppointmentSchema), createAppointment);
router.put("/:id", onlyAdmin, validateBody(updateAppointmentSchema), updateAppointment);
router.patch("/:id", onlyAdmin, validateBody(updateAppointmentSchema), updateAppointment);
router.delete("/:id", onlyAdmin, validateQuery(deleteQuerySchema), deleteAppointment);

export default router;
