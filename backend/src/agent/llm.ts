// El modelo: ChatGroq habla con la API de Groq (plan gratuito, key en https://console.groq.com/keys).
// temperature 0: respuestas estables, lo que queremos para elegir herramientas.
// streaming: Groq manda la respuesta token por token en vez de toda junta al final.
import { ChatGroq } from "@langchain/groq";

// gpt-oss-20b: el mas rapido y barato de Groq con tool calling, disponible en el plan gratuito.
// Se puede cambiar con GROQ_MODEL sin tocar codigo.
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";

let llm: ChatGroq | null = null;

// Se crea recien en el primer mensaje: si falta GROQ_API_KEY el resto de la API sigue funcionando
// y solo el chat responde 503.
export function getLlm(): ChatGroq | null {
  if (!process.env.GROQ_API_KEY) return null;
  llm ??= new ChatGroq({ model: MODEL, temperature: 0, streaming: true });
  return llm;
}
