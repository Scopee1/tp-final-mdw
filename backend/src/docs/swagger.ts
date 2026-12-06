// Especificacion Swagger 2.0 de la API, servida en /api/docs (interfaz) y /api/docs.json (JSON).
// Se escribe a mano para que coincida con los schemas de Zod y los codigos que devuelven los
// controllers. Los limites salen de las mismas constantes que usa la validacion.
import { PAGINATION, RECORD_STATUSES } from "../constants/pagination.constants.js";
import { HEALTH_INSURANCE_LIMITS, HEALTH_INSURANCE_TYPES } from "../constants/healthInsurance.constants.js";
import { PATIENT_LIMITS, SESSION_MODALITIES } from "../constants/patient.constants.js";
import {
  APPOINTMENT_DURATIONS,
  APPOINTMENT_LIMITS,
  APPOINTMENT_MODALITIES,
  APPOINTMENT_STATUSES,
} from "../constants/appointment.constants.js";

type Json = Record<string, unknown>;

// ── Piezas reutilizables ─────────────────────────────────────────────────────────────────────

const ref = (name: string) => ({ $ref: `#/definitions/${name}` });

const errorResponse = (description: string) => ({ description, schema: ref("Error") });

const RESPONSES = {
  400: errorResponse("Datos inválidos: `error.details` indica el mensaje de cada campo"),
  401: errorResponse("Sesión requerida"),
  403: errorResponse("El usuario no tiene rol admin"),
  404: errorResponse("No existe un registro con ese id"),
  409: errorResponse("Conflicto con otro registro (duplicado o en uso)"),
  500: errorResponse("Error interno"),
};

const SESSION_REQUIRED = [{ sessionCookie: [] }];

const idParam = { name: "id", in: "path", required: true, type: "string", description: "Id de MongoDB (24 caracteres hexadecimales)" };

const pageParams = [
  { name: "page", in: "query", type: "integer", minimum: 1, default: PAGINATION.defaultPage },
  { name: "limit", in: "query", type: "integer", minimum: 1, maximum: PAGINATION.maxLimit, default: PAGINATION.defaultLimit },
];

const searchParam = (description: string) => ({ name: "search", in: "query", type: "string", maxLength: 80, description });

const statusParam = {
  name: "status",
  in: "query",
  type: "string",
  enum: [...RECORD_STATUSES],
  default: "active",
  description: "Registros activos, dados de baja o todos",
};

const hardParam = {
  name: "hard",
  in: "query",
  type: "boolean",
  default: false,
  description: "false: baja lógica (se conserva el registro). true: baja física (se borra de la base).",
};

const bodyParam = (schemaName: string, description = "Datos del registro") => ({
  name: "body",
  in: "body",
  required: true,
  description,
  schema: ref(schemaName),
});

const paginated = (itemName: string) => ({
  type: "object",
  properties: {
    data: { type: "array", items: ref(itemName) },
    meta: ref("PaginationMeta"),
  },
});

// CRUD estandar de un recurso: listado, detalle, alta, edicion (PUT/PATCH) y baja logica o fisica.
function crudPaths(options: {
  path: string;
  tag: string;
  item: string;
  input: string;
  updateInput: string;
  label: string;
  listParams: Json[];
  listSecurity?: Json[];
  listDescription?: string;
  getSecurity?: Json[];
  deleteNote: string;
}): Record<string, Json> {
  const { path, tag, item, input, updateInput, label, listParams, deleteNote } = options;
  const update = (summary: string, description: string) => ({
    tags: [tag],
    summary,
    description,
    security: SESSION_REQUIRED,
    parameters: [idParam, bodyParam(updateInput, "Uno o más campos a modificar")],
    responses: { 200: { description: "Registro actualizado", schema: ref(item) }, ...pick(400, 401, 403, 404, 409, 500) },
  });

  return {
    [path]: {
      get: {
        tags: [tag],
        summary: `Listar ${label}`,
        description: options.listDescription,
        ...(options.listSecurity ? { security: options.listSecurity } : {}),
        parameters: listParams,
        responses: { 200: { description: "Página de resultados", schema: paginated(item) }, ...pick(400, 401, 403, 500) },
      },
      post: {
        tags: [tag],
        summary: `Crear (${label})`,
        security: SESSION_REQUIRED,
        parameters: [bodyParam(input)],
        responses: { 201: { description: "Registro creado", schema: ref(item) }, ...pick(400, 401, 403, 409, 500) },
      },
    },
    [`${path}/{id}`]: {
      get: {
        tags: [tag],
        summary: "Obtener por id",
        ...(options.getSecurity ? { security: options.getSecurity } : {}),
        parameters: [idParam],
        responses: { 200: { description: "Registro encontrado", schema: ref(item) }, ...pick(400, 401, 403, 404, 500) },
      },
      put: update("Editar", "Mismos campos que el alta, todos opcionales (al menos uno)."),
      patch: update("Editar parcialmente", "Igual que PUT: solo se modifican los campos enviados."),
      delete: {
        tags: [tag],
        summary: "Dar de baja o eliminar",
        description: deleteNote,
        security: SESSION_REQUIRED,
        parameters: [idParam, hardParam],
        responses: {
          200: { description: "Baja lógica: devuelve el registro actualizado", schema: ref(item) },
          204: { description: "Baja física: sin contenido" },
          ...pick(400, 401, 403, 404, 409, 500),
        },
      },
    },
  };
}

function pick(...codes: (keyof typeof RESPONSES)[]) {
  return Object.fromEntries(codes.map((code) => [code, RESPONSES[code]]));
}

const objectId = { type: "string", example: "6b146ff5aafb9f83a574afa0" };
const date = { type: "string", format: "date", example: "2026-12-07" };
const dateTime = { type: "string", format: "date-time", example: "2026-12-07T13:00:00.000Z" };

// ── Definiciones ─────────────────────────────────────────────────────────────────────────────

const healthInsuranceFields = {
  name: { type: "string", minLength: HEALTH_INSURANCE_LIMITS.nameMinLength, maxLength: HEALTH_INSURANCE_LIMITS.nameMaxLength, example: "OSDE" },
  type: { type: "string", enum: [...HEALTH_INSURANCE_TYPES] },
  copayment: { type: "number", minimum: 0, maximum: HEALTH_INSURANCE_LIMITS.maxCopayment, example: 2500, description: "Coseguro en pesos" },
  requiresAuthorization: { type: "boolean" },
  agreementDate: { ...date, description: `Puede ser futura, hasta ${HEALTH_INSURANCE_LIMITS.maxAgreementDaysAhead} días` },
  notes: { type: "string", maxLength: HEALTH_INSURANCE_LIMITS.notesMaxLength },
};

const clinicalHistory = {
  type: "object",
  properties: {
    background: { type: "string", maxLength: PATIENT_LIMITS.longTextMaxLength },
    allergies: { type: "string", maxLength: PATIENT_LIMITS.longTextMaxLength },
    currentMedication: { type: "string", maxLength: PATIENT_LIMITS.longTextMaxLength },
    diagnoses: { type: "array", maxItems: PATIENT_LIMITS.maxDiagnoses, items: objectId, description: "Ids del catálogo DSM-5" },
  },
};

const patientFields = {
  firstName: { type: "string", minLength: PATIENT_LIMITS.nameMinLength, maxLength: PATIENT_LIMITS.nameMaxLength, example: "Lucía" },
  lastName: { type: "string", minLength: PATIENT_LIMITS.nameMinLength, maxLength: PATIENT_LIMITS.nameMaxLength, example: "Fernández" },
  dni: { type: "string", pattern: "^\\d{7,8}$", example: "38123456" },
  birthDate: { ...date, example: "1994-05-20" },
  phone: { type: "string", example: "11 5555-0101" },
  email: { type: "string", format: "email", description: "Opcional; puede ser cadena vacía" },
  healthInsurance: { ...objectId, description: "Obra social activa, o null si es particular" },
  memberNumber: { type: "string", maxLength: PATIENT_LIMITS.memberNumberMaxLength },
  clinicalHistory,
};

const appointmentFields = {
  patient: { ...objectId, description: "Paciente activo" },
  startsAt: { ...dateTime, description: "Lunes a viernes de 9 a 18 (hora de Argentina); sin superponerse con otro turno" },
  durationMinutes: { type: "integer", enum: [...APPOINTMENT_DURATIONS] },
  modality: { type: "string", enum: [...APPOINTMENT_MODALITIES] },
  status: { type: "string", enum: [...APPOINTMENT_STATUSES], default: "scheduled" },
  depositPaid: { type: "boolean", default: false },
  notes: { type: "string", maxLength: APPOINTMENT_LIMITS.notesMaxLength },
};

const timestamps = { createdAt: dateTime, updatedAt: dateTime };

const definitions = {
  Error: {
    type: "object",
    properties: {
      success: { type: "boolean", example: false },
      error: {
        type: "object",
        properties: {
          message: { type: "string", example: "Los datos enviados no son válidos" },
          details: {
            type: "object",
            description: "Mensajes por campo (solo en errores de validación)",
            additionalProperties: { type: "array", items: { type: "string" } },
            example: { name: ["El nombre debe tener al menos 2 caracteres"] },
          },
        },
      },
    },
  },
  PaginationMeta: {
    type: "object",
    properties: {
      total: { type: "integer", example: 6 },
      page: { type: "integer", example: 1 },
      limit: { type: "integer", example: 10 },
      totalPages: { type: "integer", example: 1 },
    },
  },
  HealthInsuranceInput: {
    type: "object",
    required: ["name", "type", "copayment", "requiresAuthorization", "agreementDate"],
    properties: healthInsuranceFields,
  },
  HealthInsuranceUpdate: {
    type: "object",
    properties: { ...healthInsuranceFields, isActive: { type: "boolean", description: "true reactiva una cobertura dada de baja" } },
  },
  HealthInsurance: {
    type: "object",
    properties: {
      _id: objectId,
      ...healthInsuranceFields,
      isActive: { type: "boolean" },
      deactivatedAt: { ...dateTime, "x-nullable": true },
      ...timestamps,
    },
  },
  Diagnosis: {
    type: "object",
    properties: {
      _id: objectId,
      code: { type: "string", example: "F41.1" },
      name: { type: "string", example: "Trastorno de ansiedad generalizada" },
      category: { type: "string", example: "Trastornos de ansiedad" },
    },
  },
  EvolutionInput: {
    type: "object",
    required: ["sessionDate", "durationMinutes", "modality", "note"],
    properties: {
      sessionDate: { ...dateTime, description: "No puede ser futura" },
      durationMinutes: { type: "integer", minimum: PATIENT_LIMITS.evolutionMinMinutes, maximum: PATIENT_LIMITS.evolutionMaxMinutes },
      modality: { type: "string", enum: [...SESSION_MODALITIES] },
      note: { type: "string", minLength: PATIENT_LIMITS.noteMinLength, maxLength: PATIENT_LIMITS.noteMaxLength },
      diagnosis: { ...objectId, "x-nullable": true },
    },
  },
  Evolution: {
    type: "object",
    properties: {
      _id: objectId,
      sessionDate: dateTime,
      durationMinutes: { type: "integer" },
      modality: { type: "string", enum: [...SESSION_MODALITIES] },
      note: { type: "string" },
      diagnosis: { ...ref("Diagnosis"), "x-nullable": true },
      createdAt: dateTime,
    },
  },
  PatientInput: {
    type: "object",
    required: ["firstName", "lastName", "dni", "birthDate", "phone"],
    properties: patientFields,
  },
  PatientUpdate: {
    type: "object",
    properties: { ...patientFields, isActive: { type: "boolean", description: "true reactiva un paciente dado de baja" } },
  },
  Patient: {
    type: "object",
    description: "En el detalle, la obra social, los diagnósticos y las evoluciones vienen completos (populate).",
    properties: {
      _id: objectId,
      ...patientFields,
      evolutions: { type: "array", items: ref("Evolution") },
      isActive: { type: "boolean" },
      deactivatedAt: { ...dateTime, "x-nullable": true },
      ...timestamps,
    },
  },
  AppointmentInput: {
    type: "object",
    required: ["patient", "startsAt", "durationMinutes", "modality"],
    properties: appointmentFields,
  },
  AppointmentUpdate: { type: "object", properties: appointmentFields },
  Appointment: {
    type: "object",
    properties: {
      _id: objectId,
      ...appointmentFields,
      patient: {
        type: "object",
        description: "Datos básicos del paciente (populate)",
        properties: { _id: objectId, firstName: { type: "string" }, lastName: { type: "string" }, dni: { type: "string" }, phone: { type: "string" } },
      },
      endsAt: dateTime,
      cancelledAt: { ...dateTime, "x-nullable": true },
      ...timestamps,
    },
  },
  Availability: {
    type: "object",
    properties: {
      slotMinutes: { type: "integer", example: 60 },
      workingWeekdays: { type: "array", items: { type: "integer" }, example: [1, 2, 3, 4, 5] },
      days: {
        type: "array",
        items: {
          type: "object",
          properties: {
            date: date,
            slots: {
              type: "array",
              items: {
                type: "object",
                properties: { startsAt: dateTime, endsAt: dateTime, available: { type: "boolean" } },
              },
            },
          },
        },
      },
    },
  },
  ChatInput: {
    type: "object",
    required: ["message"],
    properties: { message: { type: "string", minLength: 1, maxLength: 500, example: "¿Qué obras sociales atienden?" } },
  },
  SessionUser: {
    type: "object",
    properties: {
      id: { type: "string" },
      name: { type: "string", example: "Admin Mentora" },
      email: { type: "string", example: "admin@mentora.app" },
      role: { type: "string", enum: ["user", "admin"] },
      createdAt: dateTime,
    },
  },
  AuthSession: {
    type: "object",
    properties: {
      token: { type: "string" },
      userId: { type: "string" },
      expiresAt: dateTime,
      ipAddress: { type: "string" },
      userAgent: { type: "string" },
      createdAt: dateTime,
    },
  },
};

// ── Endpoints ────────────────────────────────────────────────────────────────────────────────

const authBody = (properties: Json, required: string[]) => ({
  name: "body",
  in: "body",
  required: true,
  schema: { type: "object", required, properties },
});

const authPaths: Record<string, Json> = {
  "/auth/sign-up/email": {
    post: {
      tags: ["Autenticación"],
      summary: "Registrarse",
      description: "Crea la cuenta con rol `user` e inicia sesión (setea la cookie). Endpoint de Better Auth.",
      parameters: [
        authBody(
          {
            name: { type: "string", example: "Ana Pérez" },
            email: { type: "string", format: "email", example: "ana@example.com" },
            password: { type: "string", minLength: 8 },
          },
          ["name", "email", "password"]
        ),
      ],
      responses: {
        200: { description: "Cuenta creada", schema: { type: "object", properties: { user: ref("SessionUser"), token: { type: "string" } } } },
        422: { description: "Ya existe una cuenta con ese email" },
      },
    },
  },
  "/auth/sign-in/email": {
    post: {
      tags: ["Autenticación"],
      summary: "Iniciar sesión",
      description: "Setea la cookie `better-auth.session_token` (en producción con prefijo `__Secure-`).",
      parameters: [
        authBody(
          { email: { type: "string", format: "email", example: "admin@mentora.app" }, password: { type: "string" } },
          ["email", "password"]
        ),
      ],
      responses: {
        200: { description: "Sesión iniciada", schema: { type: "object", properties: { user: ref("SessionUser"), token: { type: "string" } } } },
        401: { description: "Email o contraseña incorrectos" },
      },
    },
  },
  "/auth/sign-out": {
    post: {
      tags: ["Autenticación"],
      summary: "Cerrar sesión",
      description: "Borra la sesión de la base y la cookie.",
      security: SESSION_REQUIRED,
      responses: { 200: { description: "Sesión cerrada" } },
    },
  },
  "/auth/get-session": {
    get: {
      tags: ["Autenticación"],
      summary: "Sesión actual",
      description: "Devuelve `null` si no hay sesión.",
      responses: {
        200: {
          description: "Usuario y sesión, o null",
          schema: { type: "object", "x-nullable": true, properties: { user: ref("SessionUser"), session: ref("AuthSession") } },
        },
      },
    },
  },
  "/auth/admin/list-users": {
    get: {
      tags: ["Usuarios y sesiones"],
      summary: "Listar usuarios",
      description: "Plugin `admin` de Better Auth. Solo admin.",
      security: SESSION_REQUIRED,
      parameters: [
        { name: "limit", in: "query", type: "integer" },
        { name: "offset", in: "query", type: "integer" },
        { name: "searchField", in: "query", type: "string", enum: ["email", "name"] },
        { name: "searchOperator", in: "query", type: "string", enum: ["contains", "starts_with", "ends_with"] },
        { name: "searchValue", in: "query", type: "string" },
      ],
      responses: {
        200: {
          description: "Usuarios y total",
          schema: { type: "object", properties: { users: { type: "array", items: ref("SessionUser") }, total: { type: "integer" } } },
        },
        401: { description: "Sesión requerida" },
        403: { description: "Solo admin" },
      },
    },
  },
  "/auth/admin/set-role": {
    post: {
      tags: ["Usuarios y sesiones"],
      summary: "Cambiar el rol de un usuario",
      description: "Solo admin. No se puede cambiar el propio rol (400).",
      security: SESSION_REQUIRED,
      parameters: [authBody({ userId: { type: "string" }, role: { type: "string", enum: ["user", "admin"] } }, ["userId", "role"])],
      responses: { 200: { description: "Rol actualizado" }, 400: { description: "Intento de cambiar el propio rol" }, 403: { description: "Solo admin" } },
    },
  },
  "/auth/admin/list-user-sessions": {
    post: {
      tags: ["Usuarios y sesiones"],
      summary: "Sesiones activas de un usuario",
      security: SESSION_REQUIRED,
      parameters: [authBody({ userId: { type: "string" } }, ["userId"])],
      responses: {
        200: { description: "Sesiones", schema: { type: "object", properties: { sessions: { type: "array", items: ref("AuthSession") } } } },
        403: { description: "Solo admin" },
      },
    },
  },
  "/auth/admin/revoke-user-session": {
    post: {
      tags: ["Usuarios y sesiones"],
      summary: "Revocar una sesión",
      description: "Borra la sesión: el próximo pedido de ese navegador responde 401.",
      security: SESSION_REQUIRED,
      parameters: [authBody({ sessionToken: { type: "string" } }, ["sessionToken"])],
      responses: { 200: { description: "Sesión revocada" }, 403: { description: "Solo admin" } },
    },
  },
  "/auth/admin/revoke-user-sessions": {
    post: {
      tags: ["Usuarios y sesiones"],
      summary: "Revocar todas las sesiones de un usuario",
      security: SESSION_REQUIRED,
      parameters: [authBody({ userId: { type: "string" } }, ["userId"])],
      responses: { 200: { description: "Sesiones revocadas" }, 403: { description: "Solo admin" } },
    },
  },
};

const paths: Record<string, Json> = {
  ...authPaths,
  ...crudPaths({
    path: "/health-insurances",
    tag: "Obras sociales",
    item: "HealthInsurance",
    input: "HealthInsuranceInput",
    updateInput: "HealthInsuranceUpdate",
    label: "obras sociales y prepagas",
    listParams: [
      ...pageParams,
      searchParam("Parte del nombre"),
      { name: "type", in: "query", type: "string", enum: [...HEALTH_INSURANCE_TYPES] },
      { ...statusParam, description: "Público: solo `active`. `inactive` y `all` requieren rol admin (403)." },
    ],
    listDescription: "Público (cartilla). Con sesión de admin también lista las dadas de baja.",
    deleteNote: "La baja física solo es posible si ningún paciente tiene asignada la cobertura (409).",
  }),
  ...crudPaths({
    path: "/patients",
    tag: "Pacientes",
    item: "Patient",
    input: "PatientInput",
    updateInput: "PatientUpdate",
    label: "pacientes",
    listParams: [...pageParams, searchParam("Nombre, apellido o DNI (cada palabra en algún campo)"), statusParam],
    listSecurity: SESSION_REQUIRED,
    getSecurity: SESSION_REQUIRED,
    listDescription: "Solo admin: son datos clínicos.",
    deleteNote: "La baja física solo es posible si el paciente no tiene turnos (409).",
  }),
  "/patients/{id}/evolutions": {
    post: {
      tags: ["Pacientes"],
      summary: "Registrar una evolución",
      description: "Agrega la nota de una sesión a la historia clínica. Devuelve el paciente completo.",
      security: SESSION_REQUIRED,
      parameters: [idParam, bodyParam("EvolutionInput")],
      responses: { 201: { description: "Evolución registrada", schema: ref("Patient") }, ...pick(400, 401, 403, 404, 500) },
    },
  },
  "/appointments/availability": {
    get: {
      tags: ["Turnos"],
      summary: "Disponibilidad pública",
      description: "Franjas de 60 minutos con `available: true/false`. No informa qué paciente ocupa un turno.",
      parameters: [
        { name: "from", in: "query", type: "string", format: "date", description: "Primer día (AAAA-MM-DD). Por defecto, hoy." },
        {
          name: "days",
          in: "query",
          type: "integer",
          minimum: 1,
          maximum: APPOINTMENT_LIMITS.maxAvailabilityDays,
          default: APPOINTMENT_LIMITS.defaultAvailabilityDays,
        },
      ],
      responses: { 200: { description: "Disponibilidad por día", schema: ref("Availability") }, ...pick(400, 500) },
    },
  },
  ...crudPaths({
    path: "/appointments",
    tag: "Turnos",
    item: "Appointment",
    input: "AppointmentInput",
    updateInput: "AppointmentUpdate",
    label: "turnos",
    listParams: [
      ...pageParams,
      { name: "from", in: "query", type: "string", format: "date", description: "Desde (inclusive)" },
      { name: "to", in: "query", type: "string", format: "date", description: "Hasta (inclusive)" },
      {
        name: "status",
        in: "query",
        type: "string",
        enum: [...APPOINTMENT_STATUSES, "active", "all"],
        default: "active",
        description: "`active`: todos menos los cancelados",
      },
      { name: "patient", in: "query", type: "string", description: "Id del paciente" },
    ],
    listSecurity: SESSION_REQUIRED,
    getSecurity: SESSION_REQUIRED,
    listDescription: "Solo admin. Ordenados por fecha. Un turno que se superpone con otro responde 409 al crearlo o editarlo.",
    deleteNote: "Baja lógica = cancelar el turno (libera el horario). Baja física = borrarlo.",
  }),
  "/diagnoses": {
    get: {
      tags: ["Diagnósticos"],
      summary: "Buscar en el catálogo DSM-5",
      description: "Catálogo de solo lectura que se carga con `npm run seed`. Solo admin.",
      security: SESSION_REQUIRED,
      parameters: [searchParam("Código, nombre o categoría")],
      responses: { 200: { description: "Diagnósticos", schema: { type: "array", items: ref("Diagnosis") } }, ...pick(400, 401, 403, 500) },
    },
  },
  "/agent/chat": {
    post: {
      tags: ["Asistente"],
      summary: "Enviar un mensaje al asistente",
      description:
        "Requiere sesión. Responde con Server-Sent Events (`text/event-stream`): eventos `tool` (herramienta que usa), " +
        "`token` (fragmento de texto), `done` y `error`. Las herramientas disponibles dependen del rol.",
      security: SESSION_REQUIRED,
      produces: ["text/event-stream"],
      parameters: [bodyParam("ChatInput", "Mensaje del usuario")],
      responses: {
        200: { description: "Stream de eventos SSE" },
        ...pick(400, 401),
        503: errorResponse("Falta configurar GROQ_API_KEY"),
      },
    },
  },
};

export const swaggerDocument = {
  swagger: "2.0",
  info: {
    title: "Mentora API",
    version: "1.0.0",
    description:
      "API del consultorio de psiquiatría (TP Final de Metodologías y Desarrollos Web).\n\n" +
      "**Autenticación:** cookie de sesión de Better Auth. Para probar los endpoints protegidos desde esta página, " +
      "iniciá sesión en la aplicación (o con `POST /auth/sign-in/email`) en el mismo navegador: la cookie se envía sola.\n\n" +
      "**Errores:** todas las respuestas de error tienen el formato `{ success: false, error: { message, details? } }`.",
  },
  // Sin host ni schemes: Swagger UI usa los de la pagina, asi "Try it out" anda en local y en Render.
  basePath: "/api",
  consumes: ["application/json"],
  produces: ["application/json"],
  securityDefinitions: {
    sessionCookie: {
      type: "apiKey",
      in: "header",
      name: "Cookie",
      description: "Cookie `better-auth.session_token` (la manda el navegador). Las rutas marcadas requieren rol admin, salvo que se indique otra cosa.",
    },
  },
  tags: [
    { name: "Autenticación", description: "Endpoints de Better Auth" },
    { name: "Obras sociales", description: "Modelo healthInsurances" },
    { name: "Turnos", description: "Modelo appointments" },
    { name: "Pacientes", description: "Pacientes con historia clínica y evoluciones" },
    { name: "Diagnósticos", description: "Catálogo DSM-5" },
    { name: "Usuarios y sesiones", description: "Plugin admin de Better Auth" },
    { name: "Asistente", description: "Agente LLM" },
  ],
  paths,
  definitions,
};
