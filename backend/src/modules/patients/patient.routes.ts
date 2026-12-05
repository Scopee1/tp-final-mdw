import { Router } from "express";
import { ROLES } from "../../auth/roles.js";
import { requireAuth, requireRole } from "../../middlewares/auth.js";
import * as controller from "./patient.controller.js";

export const patientRouter = Router();

patientRouter.use(requireAuth, requireRole(ROLES.admin));

patientRouter.get("/", controller.list);
patientRouter.get("/:id", controller.getById);
patientRouter.post("/", controller.create);
patientRouter.put("/:id", controller.update);
patientRouter.patch("/:id", controller.update);
patientRouter.delete("/:id", controller.remove);
patientRouter.post("/:id/evolutions", controller.addEvolution);
