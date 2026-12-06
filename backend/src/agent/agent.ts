// El agente: modelo + prompt + tools. createAgent arma el loop ReAct:
//   1. manda los mensajes al modelo
//   2. si el modelo pide una tool → la ejecuta y agrega el resultado a la conversacion
//   3. vuelve a 1 hasta que el modelo responde texto sin pedir tools
import { createAgent, type BaseMessage } from "langchain";
import type { ChatGroq } from "@langchain/groq";
import { buildSystemPrompt } from "./prompts.js";
import { adminTools, publicTools } from "./tools/index.js";
import { AgentContext, agentContextSchema } from "./context.js";

// Lo que el agente le informa al controller mientras trabaja. No sabe nada de HTTP: el controller
// decide como mandarlo (aca, como eventos SSE).
export type AgentEvent =
  | { type: "token"; text: string }
  | { type: "tool"; name: string; args: Record<string, unknown> };

// async generator: entrega eventos a medida que llegan, en vez de la respuesta entera al final.
export async function* streamAgent(
  llm: ChatGroq,
  message: string,
  context: AgentContext,
  signal: AbortSignal
): AsyncGenerator<AgentEvent> {
  const isAdmin = context.user.role === "admin";

  // Se arma por pedido porque el prompt lleva la fecha de hoy y las tools dependen del rol.
  const agent = createAgent({
    model: llm,
    tools: isAdmin ? adminTools : publicTools,
    systemPrompt: buildSystemPrompt(context.user.role),
    contextSchema: agentContextSchema,
  });

  // "messages": cada token apenas se genera → texto en vivo.
  // "updates": cada mensaje completo al terminar un paso → que tools pidio y con que argumentos.
  // recursionLimit corta el loop si el modelo se queda llamando tools sin parar.
  const stream = await agent.stream(
    { messages: [{ role: "user", content: message }] },
    { streamMode: ["messages", "updates"], recursionLimit: 10, signal, context }
  );

  for await (const [mode, payload] of stream) {
    if (mode === "messages") {
      const [chunk] = payload as [BaseMessage, unknown];
      // Solo el texto del modelo va al usuario: el resultado crudo de las tools lo lee el modelo.
      if (chunk.type === "ai" && chunk.text) yield { type: "token", text: chunk.text };
      continue;
    }

    for (const update of Object.values(payload as Record<string, { messages?: BaseMessage[] }>)) {
      for (const msg of update?.messages ?? []) {
        if (msg.type !== "ai" || !("tool_calls" in msg) || !Array.isArray(msg.tool_calls)) continue;
        for (const call of msg.tool_calls) {
          console.log(`[agent] ${context.user.role} → ${call.name} ${JSON.stringify(call.args)}`);
          yield { type: "tool", name: call.name, args: call.args };
        }
      }
    }
  }
}
