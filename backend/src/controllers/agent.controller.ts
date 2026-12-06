// Controller del chat: responde con Server-Sent Events (SSE). En vez de un JSON al final, la
// respuesta queda abierta y se van escribiendo eventos a medida que el agente trabaja:
//
//   event: tool    data: {"type":"tool","name":"get_practice_stats","args":{}}
//   event: token   data: {"type":"token","text":"Tenés "}
//   event: done    data: {}
//
// Cada evento termina con una linea en blanco. Asi el front muestra el texto mientras se genera.
import { Request, Response } from "express";
import { streamAgent } from "../agent/agent.js";
import { getLlm } from "../agent/llm.js";
import { ChatInput } from "../schemas/agent.schema.js";
import { sendError } from "../lib/http-error.js";

function sendEvent(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function chat(req: Request<{}, {}, ChatInput>, res: Response): Promise<void> {
  const llm = getLlm();
  if (!llm) {
    sendError(res, 503, "El asistente no está configurado (falta GROQ_API_KEY)");
    return;
  }

  // Si el usuario cierra la pestaña o cancela, se corta el agente y la llamada a Groq.
  const abort = new AbortController();
  res.on("close", () => abort.abort());

  // Desde aca el status ya es 200: los errores se mandan como evento. Auth y validacion corren
  // antes, en la ruta, y esos si responden 401/400 con el JSON de error de siempre.
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();

  try {
    // El usuario sale de la sesion (authMiddleware), nunca del body: el cliente no puede decir "soy admin".
    const user = req.user!;
    const context = { user: { id: user.id, name: user.name, role: user.role ?? "user" } };

    for await (const event of streamAgent(llm, req.body.message, context, abort.signal)) {
      sendEvent(res, event.type, event);
    }
    sendEvent(res, "done", {});
  } catch (error) {
    if (!abort.signal.aborted) {
      // El detalle (rate limit de Groq, etc.) queda en el log; al usuario, un mensaje claro.
      console.error("[agent] error:", error instanceof Error ? error.message : error);
      const rateLimited = (error as { status?: number })?.status === 429;
      sendEvent(res, "error", {
        message: rateLimited
          ? "El asistente recibió muchas consultas seguidas. Probá de nuevo en un minuto."
          : "El asistente no pudo responder",
      });
    }
  } finally {
    res.end();
  }
}
