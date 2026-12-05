import { Router } from "express";
import { ROLES } from "../../auth/roles.js";
import { requireAuth, requireRole } from "../../middlewares/auth.js";
import * as controller from "./appointment.controller.js";

export const appointmentRouter = Router();

const adminOnly = [requireAuth, requireRole(ROLES.admin)];

appointmentRouter.get("/availability", controller.availability);
appointmentRouter.get("/", ...adminOnly, controller.list);
appointmentRouter.get("/:id", ...adminOnly, controller.getById);
appointmentRouter.post("/", ...adminOnly, controller.create);
appointmentRouter.put("/:id", ...adminOnly, controller.update);
appointmentRouter.patch("/:id", ...adminOnly, controller.update);
appointmentRouter.delete("/:id", ...adminOnly, controller.remove);
