// Herramientas del profesional (rol admin). Son de solo lectura: el agente consulta, no modifica
// datos clinicos. Cada una vuelve a chequear el rol adentro (isAdminContext), igual que
// requireRole("admin") en la API: el prompt guia al modelo, pero no protege.
import { tool, type ToolRuntime } from "langchain";
import { z } from "zod";
import { isValidObjectId } from "mongoose";
import * as patientsService from "../../services/patients.service.js";
import * as appointmentsService from "../../services/appointments.service.js";
import * as statsService from "../../services/stats.service.js";
import { listAppointmentsSchema } from "../../schemas/appointment.schema.js";
import { listPatientsSchema } from "../../schemas/patient.schema.js";
import { APPOINTMENT_STATUSES } from "../../constants/appointment.constants.js";
import { AgentContext, FORBIDDEN, isAdminContext } from "../context.js";
import { ageFrom, formatDateKey, formatDateTime, STATUS_LABELS } from "../format.js";
import { withoutNulls } from "./without-nulls.js";

const MAX_RESULTS = 20;
const NOTE_PREVIEW_LENGTH = 300;
const LAST_EVOLUTIONS = 3;

type Runtime = ToolRuntime<unknown, AgentContext>;

interface PopulatedName {
  name?: string;
}

interface PopulatedPatient {
  firstName?: string;
  lastName?: string;
}

const fullName = (patient: unknown) => {
  const { firstName = "", lastName = "" } = (patient ?? {}) as PopulatedPatient;
  return `${lastName}, ${firstName}`.trim();
};

const insuranceName = (healthInsurance: unknown) =>
  (healthInsurance as PopulatedName | null)?.name ?? "Particular (sin cobertura)";

const truncate = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text);

const dateKey = z.string().nullish();

export const getPracticeStatsTool = tool(
  async (_args, runtime: Runtime) => {
    if (!isAdminContext(runtime.context)) return FORBIDDEN;
    const stats = await statsService.getPracticeStats();
    return JSON.stringify({ ...stats, today: formatDateKey(stats.today) });
  },
  {
    name: "get_practice_stats",
    description:
      "Resumen numérico del consultorio, ya calculado en la base de datos: pacientes activos e inactivos, " +
      "pacientes por obra social, turnos de hoy y de los próximos 7 días, turnos futuros sin seña, ausentes " +
      "de los últimos 30 días, turnos del mes actual por estado y evoluciones cargadas en el mes. " +
      "Usala para cualquier pregunta de cantidades generales.",
    schema: z.object({}),
  }
);

export const searchPatientsTool = tool(
  async (args, runtime: Runtime) => {
    if (!isAdminContext(runtime.context)) return FORBIDDEN;
    const filters = listPatientsSchema.parse({ ...withoutNulls(args), limit: MAX_RESULTS });
    const { data, meta } = await patientsService.listPatients(filters);
    return JSON.stringify({
      total: meta.total,
      patients: data.map((patient) => ({
        id: patient._id.toString(),
        name: fullName(patient),
        dni: patient.dni,
        age: ageFrom(patient.birthDate),
        healthInsurance: insuranceName(patient.healthInsurance),
        active: patient.isActive,
      })),
    });
  },
  {
    name: "search_patients",
    description:
      "Busca pacientes por nombre, apellido o DNI. Devuelve el total y hasta 20 resultados con su id. " +
      "Sin texto de búsqueda lista todos los activos.",
    schema: z.object({
      search: z.string().trim().max(80).nullish().describe("Nombre, apellido o DNI (o parte)"),
      status: z.enum(["active", "inactive", "all"]).nullish().describe("Por defecto solo activos"),
    }),
  }
);

export const getPatientSummaryTool = tool(
  async ({ id }, runtime: Runtime) => {
    if (!isAdminContext(runtime.context)) return FORBIDDEN;
    if (!isValidObjectId(id)) return "El id no es válido: primero buscá al paciente con search_patients.";

    const patient = await patientsService.findPatientById(id);
    if (!patient) return "No existe un paciente con ese id.";

    const appointments = await statsService.getPatientAppointmentStats(id);
    const { clinicalHistory } = patient;
    const diagnoses = clinicalHistory.diagnoses as unknown as { code: string; name: string }[];

    return JSON.stringify({
      name: fullName(patient),
      dni: patient.dni,
      age: ageFrom(patient.birthDate),
      phone: patient.phone,
      healthInsurance: insuranceName(patient.healthInsurance),
      memberNumber: patient.memberNumber || null,
      active: patient.isActive,
      diagnoses: diagnoses.map((diagnosis) => `${diagnosis.code} ${diagnosis.name}`),
      allergies: clinicalHistory.allergies || null,
      currentMedication: clinicalHistory.currentMedication || null,
      totalEvolutions: patient.evolutions.length,
      lastEvolutions: patient.evolutions.slice(0, LAST_EVOLUTIONS).map((evolution) => ({
        date: formatDateTime(evolution.sessionDate),
        modality: evolution.modality,
        note: truncate(evolution.note, NOTE_PREVIEW_LENGTH),
      })),
      nextAppointment: appointments.nextAppointment
        ? {
            date: formatDateTime(appointments.nextAppointment.startsAt),
            modality: appointments.nextAppointment.modality,
            depositPaid: appointments.nextAppointment.depositPaid,
          }
        : null,
      appointmentsCompleted: appointments.completed,
      appointmentsNoShow: appointments.noShow,
      appointmentsCancelled: appointments.cancelled,
    });
  },
  {
    name: "get_patient_summary",
    description:
      "Ficha resumida de un paciente por su id: datos personales, obra social, diagnósticos, medicación, " +
      "últimas 3 evoluciones, próximo turno y cantidad de turnos realizados, ausentes y cancelados. " +
      "Primero obtené el id con search_patients.",
    schema: z.object({ id: z.string().describe("Id del paciente (obtenido con search_patients)") }),
  }
);

export const listAppointmentsTool = tool(
  async (args, runtime: Runtime) => {
    if (!isAdminContext(runtime.context)) return FORBIDDEN;
    const { patientSearch, ...rest } = withoutNulls(args);

    // El modelo habla de pacientes por nombre: se resuelve aca a un id con el mismo service de la API.
    let patient: string | undefined;
    if (patientSearch) {
      const matches = await patientsService.listPatients(
        listPatientsSchema.parse({ search: patientSearch, status: "all", limit: 5 })
      );
      if (matches.meta.total === 0) return `No hay pacientes que coincidan con "${patientSearch}".`;
      if (matches.meta.total > 1) {
        return JSON.stringify({
          message: "Hay más de un paciente que coincide: pedí que aclare cuál.",
          patients: matches.data.map((item) => ({ name: fullName(item), dni: item.dni })),
        });
      }
      patient = matches.data[0]._id.toString();
    }

    // safeParse: si el modelo manda una fecha mal formada, lee el error y se corrige.
    const parsed = listAppointmentsSchema.safeParse({ ...rest, patient, limit: MAX_RESULTS });
    if (!parsed.success) return `Parámetros inválidos: ${parsed.error.issues.map((issue) => issue.message).join(". ")}`;
    const { data, meta } = await appointmentsService.listAppointments(parsed.data);
    return JSON.stringify({
      total: meta.total,
      shown: data.length,
      appointments: data.map((appointment) => ({
        date: formatDateTime(appointment.startsAt),
        durationMinutes: appointment.durationMinutes,
        patient: fullName(appointment.patient),
        modality: appointment.modality,
        status: STATUS_LABELS[appointment.status],
        depositPaid: appointment.depositPaid,
      })),
    });
  },
  {
    name: "list_appointments",
    description:
      "Lista turnos ordenados por fecha, con el total que cumple los filtros (contado en la base) y hasta 20 " +
      "resultados. Filtros opcionales: rango de fechas, estado y paciente (nombre o DNI). " +
      "Para '¿cuántos turnos...?' en un período usá el campo total.",
    schema: z.object({
      from: dateKey.describe("Desde (inclusive): solo la fecha AAAA-MM-DD"),
      to: dateKey.describe("Hasta (inclusive): solo la fecha AAAA-MM-DD"),
      status: z
        .enum([...APPOINTMENT_STATUSES, "active", "all"])
        .nullish()
        .describe(
          "scheduled=programado, completed=realizado, no_show=ausente, cancelled=cancelado, " +
            "active=todos menos cancelados (por defecto), all=todos"
        ),
      patientSearch: z.string().trim().max(80).nullish().describe("Nombre, apellido o DNI del paciente"),
    }),
  }
);
