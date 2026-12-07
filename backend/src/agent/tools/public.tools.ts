// Herramientas que puede usar cualquier usuario logueado: la misma informacion que la vista publica.
// Una tool = funcion + nombre + descripcion + schema Zod. El modelo no ejecuta nada: lee la
// descripcion, decide llamarla y manda los argumentos; LangChain los valida y ejecuta la funcion.
// Como un controller cuyo cliente es el modelo: llama a los MISMOS services que la API REST.
import { tool } from "langchain";
import { z } from "zod";
import * as healthInsurancesService from "../../services/healthInsurances.service.js";
import * as appointmentsService from "../../services/appointments.service.js";
import { listHealthInsurancesSchema } from "../../schemas/healthInsurance.schema.js";
import { availabilitySchema } from "../../schemas/appointment.schema.js";
import { APPOINTMENT_LIMITS } from "../../constants/appointment.constants.js";
import { formatDateKey, formatTime } from "../format.js";
import { withoutNulls } from "./without-nulls.js";

const MAX_RESULTS = 20;

export const listHealthInsurancesTool = tool(
  async (args) => {
    const filters = listHealthInsurancesSchema.parse({ ...withoutNulls(args), limit: MAX_RESULTS, status: "active" });
    const { data, meta } = await healthInsurancesService.listHealthInsurances(filters);
    // Solo lo que el modelo necesita: menos tokens y nada interno (ids, timestamps).
    return JSON.stringify({
      total: meta.total,
      healthInsurances: data.map((item) => ({
        name: item.name,
        type: item.type === "prepaga" ? "prepaga" : "obra social",
        copayment: item.copayment,
        requiresAuthorization: item.requiresAuthorization,
      })),
    });
  },
  {
    name: "list_health_insurances",
    description:
      "Lista las obras sociales y prepagas con las que trabaja el consultorio (solo las vigentes), con su " +
      "copago en pesos y si requieren autorización previa. Filtros opcionales: texto del nombre o tipo.",
    schema: z.object({
      search: z.string().trim().max(80).nullish().describe("Parte del nombre, ej: 'OSDE'"),
      type: z.enum(["obra_social", "prepaga"]).nullish().describe("obra_social o prepaga"),
    }),
  }
);

export const getAvailabilityTool = tool(
  async (args) => {
    // Se valida aca y no en el schema de la tool: si el modelo manda algo raro (ej. "12:00" como
    // fecha), Groq rechazaria la llamada entera; asi el modelo lee el error y se corrige.
    const parsed = availabilitySchema.safeParse(withoutNulls(args));
    if (!parsed.success) return `Parámetros inválidos: ${parsed.error.issues.map((issue) => issue.message).join(". ")}`;
    const { days } = await appointmentsService.getAvailability(parsed.data);
    return JSON.stringify({
      slotMinutes: 60,
      days: days.map(({ date, slots }) => ({
        date: formatDateKey(date),
        freeSlots: slots.length === 0 ? "no atiende" : slots.filter((slot) => slot.available).map((slot) => formatTime(slot.startsAt)),
      })),
    });
  },
  {
    name: "get_availability",
    description:
      "Horarios libres para turnos (franjas de 60 minutos, lunes a viernes de 9 a 18). Devuelve, por día, " +
      "la lista de horas de inicio libres (filtrá vos mañana/tarde). No informa quién tiene los turnos ocupados.",
    schema: z.object({
      from: z.string().nullish().describe("Primer día a consultar: solo la fecha AAAA-MM-DD, sin hora. Por defecto, hoy."),
      days: z
        .number()
        .nullish()
        .describe(`Cantidad de días a consultar (1 a ${APPOINTMENT_LIMITS.maxAvailabilityDays}, por defecto 7)`),
    }),
  }
);
