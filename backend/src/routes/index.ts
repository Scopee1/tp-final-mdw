import { Router } from "express";
import healthInsurancesRouter from "./healthInsurances.routes.js";
import patientsRouter from "./patients.routes.js";
import appointmentsRouter from "./appointments.routes.js";
import diagnosesRouter from "./diagnoses.routes.js";
import agentRouter from "./agent.routes.js";

const router = Router();

router.use("/health-insurances", healthInsurancesRouter);
router.use("/patients", patientsRouter);
router.use("/appointments", appointmentsRouter);
router.use("/diagnoses", diagnosesRouter);
router.use("/agent", agentRouter);

export default router;
