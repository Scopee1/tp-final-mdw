import { Router } from "express";
import { chat } from "../controllers/agent.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { validateBody } from "../middlewares/validate.js";
import { chatSchema } from "../schemas/agent.schema.js";

const router = Router();

// Sesion obligatoria: cada mensaje gasta cuota de Groq. El rol decide que herramientas recibe el agente.
router.post("/chat", authMiddleware, validateBody(chatSchema), chat);

export default router;
