// Contexto del agente: datos que las herramientas necesitan pero el modelo no ve ni puede cambiar
// (no van en los mensajes). El controller lo arma con req.user y LangChain se lo pasa a cada
// herramienta en runtime.context: es el equivalente a req.user para las tools.
import { z } from "zod";

export const agentContextSchema = z.object({
  user: z.object({
    id: z.string(),
    name: z.string(),
    role: z.string(),
  }),
});

export type AgentContext = z.infer<typeof agentContextSchema>;

// Igual que requireRole("admin") en las rutas REST, pero dentro de la herramienta: un mensaje
// ingenioso puede saltearse el prompt; este if no.
export function isAdminContext(context: AgentContext | undefined): boolean {
  return context?.user.role === "admin";
}

export const FORBIDDEN = "Permiso denegado: esta consulta es solo para el profesional (administrador).";
