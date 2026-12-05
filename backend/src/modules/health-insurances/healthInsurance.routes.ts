import { Router } from "express";
import { ROLES } from "../../auth/roles.js";
import { attachSession, requireAuth, requireRole } from "../../middlewares/auth.js";
import * as controller from "./healthInsurance.controller.js";

export const healthInsuranceRouter = Router();

const adminOnly = [requireAuth, requireRole(ROLES.admin)];

healthInsuranceRouter.get("/", attachSession, controller.list);
healthInsuranceRouter.get("/:id", attachSession, controller.getById);
healthInsuranceRouter.post("/", ...adminOnly, controller.create);
healthInsuranceRouter.put("/:id", ...adminOnly, controller.update);
healthInsuranceRouter.patch("/:id", ...adminOnly, controller.update);
healthInsuranceRouter.delete("/:id", ...adminOnly, controller.remove);
