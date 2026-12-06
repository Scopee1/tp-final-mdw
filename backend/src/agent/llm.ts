// El modelo: ChatGroq habla con la API de Groq (plan gratuito, key en https://console.groq.com/keys).
// temperature 0: respuestas estables, lo que queremos para elegir herramientas.
// streaming: Groq manda la respuesta token por token en vez de toda junta al final.
import { ChatGroq } from "@langchain/groq";

// gpt-oss-20b: el mas rapido y barato de Groq con tool calling, disponible en el plan gratuito.
// Se puede cambiar con GROQ_MODEL sin tocar codigo.
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";

// El plan gratuito permite 8K tokens por minuto. Si se pasa, Groq responde 429 con "retry-after"
// en segundos: si la espera es corta se reintenta solo, en vez de mostrarle un error al usuario.
const MAX_WAIT_SECONDS = 15;

interface GroqError {
  status?: number;
  headers?: Headers;
}

async function retryOnShortRateLimit(error: unknown): Promise<void> {
  const { status, headers } = (error ?? {}) as GroqError;
  if (status !== undefined && status >= 500) return; // error transitorio de Groq: reintentar
  const waitSeconds = Number(headers?.get?.("retry-after"));
  if (status !== 429 || !waitSeconds || waitSeconds > MAX_WAIT_SECONDS) throw error;
  console.log(`[agent] limite de tokens de Groq: reintento en ${waitSeconds} s`);
  await new Promise((resolve) => setTimeout(resolve, waitSeconds * 1000));
}

let llm: ChatGroq | null = null;

// Se crea recien en el primer mensaje: si falta GROQ_API_KEY el resto de la API sigue funcionando
// y solo el chat responde 503.
export function getLlm(): ChatGroq | null {
  if (!process.env.GROQ_API_KEY) return null;
  llm ??= new ChatGroq({
    model: MODEL,
    temperature: 0,
    streaming: true,
    // Razonamiento corto: estas consultas son simples y el razonamiento tambien gasta tokens.
    reasoningEffort: "low",
    maxRetries: 2,
    onFailedAttempt: retryOnShortRateLimit,
  });
  return llm;
}
