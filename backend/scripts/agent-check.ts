// Prueba el loop del agente SIN Groq: un modelo falso "decide" que tools llamar.
// Sirve para verificar tools + permisos + Mongo sin gastar cuota. Correr: npm run agent:check
import "dotenv/config";
import assert from "node:assert/strict";
import { createAgent, FakeToolCallingModel } from "langchain";
import { connectMongoDB, disconnectMongoDB } from "../src/config/db.js";
import { adminTools } from "../src/agent/tools/index.js";
import { AgentContext, agentContextSchema, FORBIDDEN } from "../src/agent/context.js";

// Corre el agente con un modelo falso que pide `toolCalls` y devuelve los textos de los ToolMessage.
// Se le pasan TODAS las tools (adminTools) a proposito: asi se prueba el if de permisos de cada tool,
// que es la segunda barrera si alguna vez un usuario comun llegara a recibir una tool de admin.
async function runWithFakeModel(toolCalls: { name: string; args: Record<string, unknown> }[], context: AgentContext) {
  // Turno 1: pide las tools. Turno 2: sin tool calls → el agente termina.
  const model = new FakeToolCallingModel({ toolCalls: [toolCalls.map((c, i) => ({ ...c, id: `call_${i}` })), []] });
  const agent = createAgent({ model, tools: adminTools, contextSchema: agentContextSchema });
  const { messages } = await agent.invoke({ messages: [{ role: "user", content: "check" }] }, { context });
  return messages.filter((m) => m.type === "tool").map((m) => m.text);
}

const commonUser: AgentContext = { user: { id: "u1", name: "Paciente", role: "user" } };
const admin: AgentContext = { user: { id: "a1", name: "Profesional", role: "admin" } };

// 1. Permisos (no toca la base): un usuario comun no puede leer datos clinicos ni estadisticas.
const denied = await runWithFakeModel(
  [
    { name: "get_practice_stats", args: {} },
    { name: "search_patients", args: { search: "ana" } },
    { name: "get_patient_summary", args: { id: "665f1f77bcf86cd799439011" } },
    { name: "list_appointments", args: {} },
  ],
  commonUser
);
assert.equal(denied.length, 4);
assert.ok(denied.every((r) => r === FORBIDDEN), "un usuario comun no deberia ver datos clinicos");
console.log("[agent-check] OK: un usuario comun no accede a pacientes, turnos ni estadisticas");

await connectMongoDB();
try {
  // 2. Tools publicas contra Mongo, con los filtros en null como los manda gpt-oss.
  const [insurances, availability] = await runWithFakeModel(
    [
      { name: "list_health_insurances", args: { search: null, type: null } },
      { name: "get_availability", args: { from: null, days: 3 } },
    ],
    commonUser
  );
  assert.equal(typeof JSON.parse(insurances).total, "number", "filtros en null deberian ignorarse");
  assert.equal(JSON.parse(availability).days.length, 3);
  console.log(`[agent-check] OK: ${JSON.parse(insurances).total} obras sociales vigentes y disponibilidad de 3 dias`);

  // 3. Parametros invalidos: la tool devuelve el error como texto para que el modelo se corrija.
  const [invalid] = await runWithFakeModel([{ name: "get_availability", args: { from: "12:00" } }], commonUser);
  assert.ok(invalid.startsWith("Parámetros inválidos"), "una fecha invalida deberia volver como texto");
  console.log("[agent-check] OK: una fecha invalida vuelve como mensaje para el modelo");

  // 4. Tools de admin: las cantidades ya vienen calculadas por la base.
  const [stats, patients] = await runWithFakeModel(
    [
      { name: "get_practice_stats", args: {} },
      { name: "search_patients", args: { search: null, status: null } },
    ],
    admin
  );
  assert.notEqual(stats, FORBIDDEN);
  const { total, patients: list } = JSON.parse(patients);
  assert.equal(typeof total, "number");
  console.log(`[agent-check] OK: el admin ve estadisticas y ${total} pacientes activos`);

  // 5. Ficha de un paciente encadenando el id que devolvio search_patients.
  if (list.length > 0) {
    const [summary] = await runWithFakeModel([{ name: "get_patient_summary", args: { id: list[0].id } }], admin);
    assert.ok(JSON.parse(summary).name, "la ficha deberia traer el nombre");
    console.log("[agent-check] OK: get_patient_summary devuelve la ficha del paciente");
  }
} finally {
  await disconnectMongoDB();
}
