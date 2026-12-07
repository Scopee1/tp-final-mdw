// Chat con el agente. La respuesta llega por SSE: el texto aparece a medida que el modelo lo genera
// y, mientras corre una herramienta, se muestra que esta consultando.
// No usa RTK Query: RTK Query espera UNA respuesta por request y aca llegan muchos eventos.
import { useEffect, useRef, useState, type FormEvent } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { PageHeader } from "../components/ui/PageHeader";
import { Alert } from "../components/ui/Alert";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { readSSE } from "../lib/sse";

const MAX_LENGTH = 500;

// react-markdown no interpreta HTML crudo: si el modelo devolviera <script> se ve como texto.
// Tailwind resetea listas, margenes y tablas, por eso se reponen con variantes [&_tag].
const MARKDOWN_STYLES =
  "[&_p:not(:last-child)]:mb-2 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 " +
  "[&_strong]:font-semibold [&_table]:my-2 [&_table]:border-collapse [&_table]:text-sm " +
  "[&_th]:border [&_th]:border-slate-200 [&_th]:bg-slate-50 [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_th]:font-semibold " +
  "[&_td]:border [&_td]:border-slate-200 [&_td]:px-2 [&_td]:py-1 [&_td]:align-top";

// Lo que ve el usuario mientras el agente usa cada herramienta.
const TOOL_LABELS: Record<string, string> = {
  list_health_insurances: "Consultando obras sociales…",
  get_availability: "Consultando horarios libres…",
  get_practice_stats: "Calculando el resumen del consultorio…",
  list_appointments: "Buscando turnos…",
  search_patients: "Buscando pacientes…",
  get_patient_summary: "Leyendo la ficha del paciente…",
};

const SUGGESTIONS = {
  admin: [
    "¿Cuántos pacientes activos tengo?",
    "¿Qué turnos tengo esta semana?",
    "¿Cuál fue la última sesión de Lucía Fernández?",
    "¿Cuántos turnos sin seña hay?",
  ],
  user: [
    "¿Qué obras sociales atienden?",
    "¿Hay turnos libres el lunes a la tarde?",
    "¿Qué prepagas piden autorización?",
  ],
};

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

interface StreamPayload {
  text?: string;
  name?: string;
  message?: string;
}

export const Assistant = () => {
  const { user, isAdmin } = useCurrentUser();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const loading = status !== null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, status]);

  // Si se sale de la pagina con una respuesta en curso, se corta (y el backend corta la llamada a Groq).
  useEffect(() => () => abortRef.current?.abort(), []);

  const updateAssistant = (append: string) =>
    setMessages((prev) =>
      prev.map((m, i) => (i === prev.length - 1 ? { ...m, text: m.text + append } : m)),
    );

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || loading) return;

    setInput("");
    setError(null);
    setStatus("Pensando…");
    setMessages((prev) => [
      ...prev,
      { role: "user", text: message },
      { role: "assistant", text: "" },
    ]);

    const abort = new AbortController();
    abortRef.current = abort;

    try {
      const response = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
        signal: abort.signal,
      });

      // Sesion (401), validacion (400) o asistente sin configurar (503) fallan antes del stream: llegan como JSON.
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error?.message ?? `Error ${response.status}`);
      }

      await readSSE(response, ({ event, data }) => {
        const payload = data as StreamPayload;
        if (event === "tool" && payload.name)
          setStatus(TOOL_LABELS[payload.name] ?? "Consultando…");
        if (event === "token" && payload.text) {
          setStatus(null);
          updateAssistant(payload.text);
        }
        if (event === "error") setError(payload.message ?? "El asistente no pudo responder");
      });
    } catch (err) {
      if (!abort.signal.aborted)
        setError(err instanceof Error ? err.message : "El asistente no pudo responder");
    } finally {
      // Si no llego texto (error o cancelacion), se saca la burbuja vacia del asistente.
      setMessages((prev) =>
        prev.filter((m, i) => !(i === prev.length - 1 && m.role === "assistant" && !m.text)),
      );
      setStatus(null);
      abortRef.current = null;
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void send(input);
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Asistente"
        description={
          isAdmin
            ? "Consultá tu agenda, tus pacientes y las obras sociales. Cada pregunta es independiente."
            : "Consultá las obras sociales aceptadas y los horarios libres. Cada pregunta es independiente."
        }
      />

      <section className="flex flex-col gap-4 card">
        {messages.length === 0 ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-slate-500">
              Hola {user?.name}, podés empezar con alguna de estas preguntas:
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS[isAdmin ? "admin" : "user"].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => void send(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ul className="flex flex-col gap-3" aria-live="polite">
            {messages.map((m, i) =>
              m.role === "user" ? (
                <li
                  key={i}
                  className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-teal-700 px-4 py-2 text-sm text-white"
                >
                  {m.text}
                </li>
              ) : (
                <li
                  key={i}
                  className={`max-w-full self-start overflow-x-auto rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-2 text-sm text-slate-800 ${MARKDOWN_STYLES}`}
                >
                  {m.text ? <Markdown remarkPlugins={[remarkGfm]}>{m.text}</Markdown> : "…"}
                </li>
              ),
            )}
          </ul>
        )}

        {status && <p className="text-sm text-slate-500 italic">{status}</p>}
        {error && <Alert>{error}</Alert>}
        <div ref={endRef} />

        <form onSubmit={handleSubmit} className="flex gap-2 border-t border-slate-100 pt-4">
          <label htmlFor="assistant-input" className="sr-only">
            Mensaje
          </label>
          <input
            id="assistant-input"
            className="input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={MAX_LENGTH}
            placeholder={isAdmin ? "¿Qué turnos tengo mañana?" : "¿Qué obras sociales atienden?"}
            autoComplete="off"
          />
          {loading ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => abortRef.current?.abort()}
            >
              Cancelar
            </button>
          ) : (
            <button type="submit" className="btn-primary" disabled={!input.trim()}>
              Enviar
            </button>
          )}
        </form>
      </section>
    </div>
  );
};
