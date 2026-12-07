# Mentora TP

Sistema de gestión para un consultorio de psiquiatría, desarrollado como Trabajo Práctico Final de **Metodologías y Desarrollos Web** (UAI, Turno Mañana, 2026).

## Descripción funcional

- **Vista pública:** cartilla de obras sociales y prepagas que atiende el consultorio, y calendario de turnos disponibles (solo se informa si el horario está libre u ocupado, nunca quién tiene el turno).
- **Panel de administración (rol `admin`, el profesional):** gestión de turnos, obras sociales, pacientes con su historia clínica y evoluciones por sesión.
- **Usuarios registrados (rol `user`):** pueden iniciar sesión y consultar la información pública, pero no acceden al panel de administración.

## Demo en producción

| | URL |
|---|---|
| Aplicación | https://mentora-tp.onrender.com |
| API (healthcheck) | https://mentora-tp-api.onrender.com/health |

Usuarios de prueba:

| Rol | Email | Qué puede hacer |
|---|---|---|
| `admin` | `admin@mentora.app` | Panel de administración completo: turnos, obras sociales, pacientes |
| `user` | `user@mentora.app` | Iniciar sesión y ver la información pública (el panel le devuelve 403) |

Las contraseñas no se publican en el repositorio: se entregan junto con el TP. También se puede crear un usuario nuevo desde `/register` (queda con rol `user`).

> Los servicios están en el plan gratuito de Render: si estuvieron inactivos, el primer pedido tarda unos 50 segundos en responder mientras el servidor arranca.

## Integrantes

| Integrante | Modelos a cargo |
|---|---|
| Agostino Scopetta | `healthInsurances` (obras sociales y prepagas), `appointments` (turnos) |

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Backend | Node.js, Express 5, TypeScript, Mongoose, Zod |
| Base de datos | MongoDB Atlas |
| Autenticación | Better Auth (email y contraseña, Google, plugin `admin` para roles) |
| Frontend | React 19, Vite, TypeScript, React Router, React Hook Form, Zod |
| Estado global | Redux Toolkit y RTK Query |
| Asistente (agente LLM) | LangChain + Groq (`openai/gpt-oss-20b`, plan gratuito) |
| Despliegue | Render (Web Service para el backend y Static Site para el frontend) |

## Arquitectura

Dos proyectos independientes, cada uno con su `package.json` (npm):

```
.
├── backend/              # API REST (Express + TypeScript + Mongoose)
│   ├── scripts/          # seed.ts, datos de ejemplo y agent-check.ts
│   └── src/
│       ├── config/       # Conexión a MongoDB
│       ├── constants/    # Enums y límites de cada modelo
│       ├── controllers/  # Reciben la request y arman la respuesta (try/catch + sendError)
│       ├── lib/          # Better Auth, helpers de errores, agenda y utilidades
│       ├── middlewares/  # authMiddleware, requireRole, validateBody, validateQuery
│       ├── models/       # Schemas de Mongoose con su interfaz TypeScript
│       ├── routes/       # Un router por recurso, montados en /api
│       ├── schemas/      # Validaciones con Zod (body y query)
│       ├── services/     # Lógica de negocio y acceso a datos
│       ├── types/
│       └── server.ts
└── frontend/             # SPA (React + Vite + TypeScript + Tailwind CSS)
    └── src/
        ├── components/   # ui/ (genéricos), admin/ (formularios del panel) y public/ (cartilla y calendario)
        ├── constants/    # Enums, etiquetas y límites (los mismos que el backend)
        ├── hooks/        # useCurrentUser, useDebouncedValue, useNotice
        ├── layouts/      # Layout general y del panel
        ├── lib/          # axios (/api), cliente de Better Auth, fechas y formatos
        ├── pages/        # Una página por ruta (admin/ para el panel)
        ├── router/       # Rutas y ProtectedRoute (por sesión y rol)
        ├── schemas/      # Validaciones de formularios con Zod
        ├── store/        # Store de Redux y una API de RTK Query por recurso
        └── types/
```

**Mismo origen, sin CORS:** el frontend siempre llama a `/api` en su propio dominio. En local lo resuelve el proxy de Vite (`/api` → `http://localhost:3000`) y en Render, un rewrite del Static Site hacia el Web Service. Así la cookie de sesión de Better Auth es *first-party* y no hace falta configurar CORS ni cookies `SameSite=None`.

## Requisitos previos

- [Node.js](https://nodejs.org/) 22 o superior (incluye npm)
- Una base de datos en [MongoDB Atlas](https://www.mongodb.com/atlas) (el plan gratuito es suficiente)

## Instalación y ejecución local

1. Clonar el repositorio:

   ```bash
   git clone <url-del-repositorio>
   cd tp-final-mdw
   ```

2. Backend: instalar, crear el `.env` y completar los valores (ver [Variables de entorno](#variables-de-entorno)):

   ```bash
   cd backend
   npm install
   cp .env.example .env
   ```

3. Cargar los datos iniciales (usuarios de prueba, catálogo DSM-5, obras sociales, pacientes y turnos de ejemplo):

   ```bash
   npm run seed
   ```

4. Levantar la API en http://localhost:3000:

   ```bash
   npm run dev
   ```

5. En otra terminal, levantar el frontend en http://localhost:5173:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

Scripts de verificación: `npm run typecheck` en los dos proyectos, `npm run lint` (oxlint) y `npm run format` (Prettier con el plugin de Tailwind, que ordena las clases) en `frontend/`, y `npm run agent:check` en `backend/`.

## Frontend

- **Sesión:** la maneja el cliente de Better Auth (`useSession`, `signIn`, `signUp`, `signOut`), no Redux. El hook `useCurrentUser` expone el usuario, el rol y `isAdmin`.
- **Datos:** RTK Query con una API por recurso (`healthInsurancesApi`, `patientsApi`, `appointmentsApi`) sobre una instancia de axios con `baseURL: "/api"`, y `usersApi` sobre el cliente admin de Better Auth (`queryFn`). Las mutations invalidan los tags y los listados se actualizan solos.
- **Rutas protegidas:** `<ProtectedRoute roles={["admin"]} />` redirige a `/login` si no hay sesión y muestra "Acceso restringido" si el rol no alcanza.
- **Formularios:** React Hook Form + Zod. Si el backend rechaza un campo, el mensaje se muestra en ese input.
- **Estilos:** Tailwind CSS 4 (`@tailwindcss/vite`).

| Ruta | Acceso | Contenido |
|---|---|---|
| `/` | Público | Calendario de turnos disponibles y cartilla de obras sociales |
| `/login`, `/register` | Público | Ingreso y registro |
| `/asistente` | Usuario logueado | Chat con el asistente (las herramientas dependen del rol) |
| `/admin` | Admin | Resumen del día |
| `/admin/turnos` | Admin | Agenda: alta, edición, cancelación y baja física |
| `/admin/pacientes` | Admin | Pacientes, ficha con historia clínica y evoluciones |
| `/admin/obras-sociales` | Admin | ABM de coberturas con baja lógica y física |
| `/admin/usuarios` | Admin | Usuarios: cambio de rol y sesiones activas (ver y revocar) |

## Autenticación y roles

La autenticación usa [Better Auth](https://www.better-auth.com/) con email y contraseña. Los usuarios, sesiones y cuentas se guardan en MongoDB (colecciones `user`, `session` y `account`), y la sesión viaja en una cookie `httpOnly`. El plugin `admin` agrega el campo `role` al usuario.

| Rol | Cómo se obtiene | Permisos |
|---|---|---|
| `user` | Por defecto, al registrarse | Consultar la información pública |
| `admin` | Con `npm run seed` (no hay registro público de administradores) | Acceso al panel de administración y a todas las operaciones de escritura |

Las rutas protegidas usan dos middlewares: `authMiddleware` responde **401** si no hay sesión y `requireRole("admin")` responde **403** si el rol no alcanza.

### Panel de usuarios y sesiones (`/admin/usuarios`)

Usa los endpoints del plugin `admin` de Better Auth (`/api/auth/admin/*`), que verifican en el servidor que quien llama sea admin (un `user` recibe 403). En el frontend se consumen desde `usersApi`, con RTK Query como el resto de los recursos.

- **Listar usuarios** con búsqueda por email y paginación.
- **Cambiar el rol** (`user` ↔ `admin`) con confirmación. Nadie puede cambiar su propio rol: lo impide el panel y también un *hook* de Better Auth en el backend, para que el consultorio no se quede sin administrador.
- **Ver las sesiones activas** de cada usuario (dispositivo, IP, inicio y vencimiento) y **revocarlas** de a una o todas juntas. La sesión se borra de la base, así que el próximo pedido de ese navegador ya responde 401: a diferencia de un JWT, no hay que esperar a que venza.

### Inicio de sesión con Google

Botón **Continuar con Google** en `/login` y `/register` (`signIn.social` de Better Auth). La primera vez se crea la cuenta con rol `user`; si ya existía una cuenta con el mismo email, se vinculan (Google solo entrega emails verificados).

Configuración en [Google Auth Platform](https://console.cloud.google.com/auth/overview), con la aplicación en modo **External / In production** para que cualquier cuenta de Google pueda ingresar:

| | Orígenes de JavaScript autorizados | URI de redireccionamiento autorizados |
|---|---|---|
| Local | `http://localhost:5173` | `http://localhost:5173/api/auth/callback/google` |
| Render | `https://mentora-tp.onrender.com` | `https://mentora-tp.onrender.com/api/auth/callback/google` |

El callback usa la URL del **frontend** (`BETTER_AUTH_URL`) porque el navegador llega a la API por el proxy `/api`: así la cookie de sesión queda en el mismo dominio que la app.

### Datos iniciales (`npm run seed`)

El script es idempotente y se puede correr varias veces:

- Crea (o actualiza la contraseña de) los usuarios `SEED_ADMIN_EMAIL` con rol `admin` y `SEED_USER_EMAIL` con rol `user`.
- Carga o actualiza el catálogo de diagnósticos DSM-5.
- Si las colecciones están vacías, inserta obras sociales, pacientes con historia clínica y turnos de ejemplo en los próximos días hábiles.

## Variables de entorno

### Backend (`backend/.env`)

| Variable | Descripción | Ejemplo |
|---|---|---|
| `PORT` | Puerto HTTP de la API | `3000` |
| `NODE_ENV` | Entorno de ejecución | `development` |
| `MONGODB_URI` | Cadena de conexión de MongoDB Atlas | `mongodb+srv://...` |
| `BETTER_AUTH_SECRET` | Secreto para firmar las sesiones (uno distinto por entorno) | `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `BETTER_AUTH_URL` | URL pública **del frontend** (el navegador llega a la API por `/api`) | `http://localhost:5173` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Credencial OAuth de Google para "Continuar con Google" (opcional: sin ellas el botón muestra un aviso) | `123-abc.apps.googleusercontent.com` |
| `GROQ_API_KEY` | Key de Groq para el asistente (gratis en [console.groq.com/keys](https://console.groq.com/keys)). Sin ella, el resto de la API funciona y el chat responde 503 | `gsk_...` |
| `GROQ_MODEL` | Opcional: modelo de Groq con *tool calling* | `openai/gpt-oss-20b` |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Usuario administrador que crea el seed | `admin@mentora.app` |
| `SEED_USER_EMAIL` / `SEED_USER_PASSWORD` | Usuario común que crea el seed | `user@mentora.app` |

## Despliegue en Render

El repositorio incluye un [Blueprint](https://render.com/docs/blueprint-spec) (`render.yaml`) que crea los dos servicios:

| Servicio | Tipo | Qué hace |
|---|---|---|
| `mentora-tp-api` | Web Service (Node) | API REST. Build: `npm ci --include=dev && npm run build`, start: `npm start`, health check en `/health` |
| `mentora-tp` | Static Site | Frontend compilado (`dist/`) con dos rewrites: `/api/*` → API y `/*` → `/index.html` |

Pasos:

1. **MongoDB Atlas:** en *Network Access*, permitir `0.0.0.0/0` (Render no tiene IP fija).
2. **Render:** *New → Blueprint*, elegir este repositorio y completar `MONGODB_URI`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `GROQ_API_KEY` (`BETTER_AUTH_SECRET` se genera solo).
3. Si Render asignó URLs distintas a `https://mentora-tp.onrender.com` y `https://mentora-tp-api.onrender.com` (por ejemplo, porque el nombre estaba tomado), actualizar `BETTER_AUTH_URL` en la API y el destino del rewrite `/api/*` en el Static Site.
4. Crear los usuarios de prueba y los datos iniciales una sola vez, desde local: `npm run seed` con `MONGODB_URI` apuntando a la base de producción.

El rewrite `/api/*` hace que el navegador vea la API en el mismo dominio que el frontend: la cookie de sesión es *first-party* y no hace falta CORS.

## Endpoints

### Documentación Swagger

La especificación completa de la API (**Swagger 2.0**) se sirve desde el backend:

| | Local | Producción |
|---|---|---|
| Interfaz (Swagger UI) | http://localhost:5173/api/docs | https://mentora-tp.onrender.com/api/docs |
| Especificación JSON | http://localhost:5173/api/docs.json | https://mentora-tp.onrender.com/api/docs.json |

Documenta los 31 endpoints (propios y los de Better Auth que usa la app) con parámetros, cuerpos, respuestas y códigos de error. La especificación está en `backend/src/docs/swagger.ts` y toma los límites de las mismas constantes que usa la validación. Para probar los endpoints protegidos con *Try it out*, iniciar sesión en la app en el mismo navegador: la cookie de sesión se envía sola.

### Resumen

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/health` | Estado de la API |
| `POST` | `/api/auth/sign-up/email` | Registro (rol `user` por defecto) |
| `POST` | `/api/auth/sign-in/email` | Inicio de sesión |
| `POST` | `/api/auth/sign-out` | Cierre de sesión |
| `GET` | `/api/auth/get-session` | Sesión y usuario actual |

Los listados paginados responden `{ data: [...], meta: { total, page, limit, totalPages } }`.

### Obras sociales y prepagas (`/api/health-insurances`)

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/health-insurances` | Público | Listado paginado. Query: `page`, `limit` (máx. 50), `search`, `type` (`obra_social` | `prepaga`), `status` (`active` por defecto; `inactive` y `all` solo admin) |
| `GET` | `/api/health-insurances/:id` | Público | Detalle (las inactivas solo las ve el admin) |
| `POST` | `/api/health-insurances` | Admin | Alta → `201` |
| `PUT` / `PATCH` | `/api/health-insurances/:id` | Admin | Modificación (incluye reactivar con `isActive: true`) |
| `DELETE` | `/api/health-insurances/:id` | Admin | **Baja lógica** (`isActive: false`). Con `?hard=true`, **baja física** → `204` |

**Modelo `HealthInsurance`:** `name` (texto, único), `type` (texto: `obra_social` | `prepaga`), `copayment` (número), `requiresAuthorization` (booleano), `agreementDate` (fecha), `notes` (texto), `isActive` (booleano), `deactivatedAt` (fecha).

### Pacientes (`/api/patients`) — solo admin

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/patients` | Listado paginado. Query: `page`, `limit`, `search` (nombre, apellido o DNI), `status` |
| `GET` | `/api/patients/:id` | Ficha completa con historia clínica y evoluciones (más recientes primero) |
| `POST` | `/api/patients` | Alta → `201` |
| `PUT` / `PATCH` | `/api/patients/:id` | Modificación parcial. Si se envía `clinicalHistory`, se reemplaza completa |
| `DELETE` | `/api/patients/:id` | **Baja lógica**. Con `?hard=true`, **baja física**, solo si no tiene evoluciones (si las tiene → `409`) |
| `POST` | `/api/patients/:id/evolutions` | Registra una evolución de sesión → `201` |

La historia clínica (antecedentes, alergias, medicación actual y diagnósticos) y las evoluciones están **embebidas** en el documento del paciente, porque siempre se consultan junto con él.

### Turnos (`/api/appointments`)

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/appointments/availability` | Público | Disponibilidad por día y franja horaria (`libre`/`ocupado`), **sin datos de pacientes**. Query: `from` (AAAA-MM-DD, por defecto hoy) y `days` (1 a 14, por defecto 7) |
| `GET` | `/api/appointments` | Admin | Listado paginado con el paciente. Query: `page`, `limit`, `from`, `to`, `patient`, `status` (`active` por defecto, `all` o un estado puntual) |
| `GET` | `/api/appointments/:id` | Admin | Detalle |
| `POST` | `/api/appointments` | Admin | Alta → `201` |
| `PUT` / `PATCH` | `/api/appointments/:id` | Admin | Modificación (reprogramar, cambiar estado, seña, notas) |
| `DELETE` | `/api/appointments/:id` | Admin | **Baja lógica**: el turno pasa a `cancelled` y se libera la franja. Con `?hard=true`, **baja física** → `204` |

**Modelo `Appointment`:** `patient` (ref), `startsAt` y `endsAt` (fechas), `durationMinutes` (número: 30, 45, 60 o 90), `modality` (`presencial` | `virtual`), `status` (`scheduled`, `completed`, `no_show`, `cancelled`), `depositPaid` (booleano), `notes` (texto), `cancelledAt` (fecha).

**Reglas de agenda:**

- Horario de atención: lunes a viernes de 9 a 18 hs (hora de Argentina, UTC−3). Un turno fuera de ese horario → `400`.
- No se permiten turnos superpuestos (excepto con turnos cancelados) → `409`.
- Solo se pueden dar turnos a pacientes activos → `400`.
- La disponibilidad pública usa franjas de 60 minutos; una franja está ocupada si se superpone con algún turno no cancelado, y las franjas pasadas figuran como no disponibles.

### Diagnósticos (`/api/diagnoses`) — solo admin

Catálogo de solo lectura basado en el DSM-5 (con códigos CIE-10-MC), con búsqueda por código, nombre o categoría (`?search=`). Se carga con `npm run seed`.

### Asistente (`/api/agent`)

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/api/agent/chat` | Usuario logueado | Body `{ "message": "..." }` (máx. 500 caracteres). Responde con *Server-Sent Events*: `tool`, `token`, `done` o `error` |

## Asistente (agente LLM)

Chat en `/asistente` con un agente de LangChain (`createAgent`) sobre Groq. El modelo no accede a la base: decide qué **herramienta** llamar y el backend la ejecuta con los mismos services que usa la API REST. La respuesta llega por SSE, así que el texto aparece a medida que se genera.

| Herramienta | Rol | Qué devuelve |
|---|---|---|
| `list_health_insurances` | user y admin | Obras sociales vigentes con copago y autorización previa |
| `get_availability` | user y admin | Horarios libres por día, sin datos de quién ocupa los turnos |
| `get_practice_stats` | admin | Resumen numérico: pacientes activos, pacientes por obra social, turnos de hoy y de la semana, turnos sin seña, ausentes y evoluciones del mes |
| `list_appointments` | admin | Turnos por rango de fechas, estado o paciente, con el total |
| `search_patients` | admin | Pacientes por nombre, apellido o DNI |
| `get_patient_summary` | admin | Ficha resumida: diagnósticos, medicación, últimas 3 evoluciones y próximo turno |

Decisiones de diseño:

- **Las cantidades se calculan en MongoDB** (`countDocuments` y `aggregate` en `stats.service.ts`), no en el modelo: el agente recibe `{ "active": 3 }` en lugar de una lista para contar. Es más preciso y gasta menos tokens (el plan gratuito de Groq permite 8.000 tokens por minuto).
- **Herramientas y prompt por rol:** el usuario común no recibe las herramientas del profesional. Además, cada herramienta de admin vuelve a verificar el rol de la sesión, porque el prompt guía al modelo pero no es una barrera de seguridad.
- **Solo lectura:** el agente consulta; las altas y modificaciones se hacen desde el panel.
- **Fechas resueltas en el backend:** el prompt incluye la fecha de hoy y las herramientas devuelven fechas ya formateadas en hora de Argentina.
- **Límite de Groq:** si se supera el límite por minuto y Groq pide esperar pocos segundos, se reintenta solo; si no, el chat muestra un aviso.
- **Privacidad:** al consultar una ficha, un extracto de las notas de sesión se envía a Groq. Con datos reales correspondería un modelo propio o anonimizar la información.

`npm run agent:check` (en `backend/`) prueba el agente **sin Groq**: un modelo falso (`FakeToolCallingModel`) pide las herramientas y se verifica que un usuario común reciba "Permiso denegado" en las de admin, que los filtros en `null` se ignoren, que una fecha inválida vuelva como mensaje para el modelo y que las herramientas de admin lean la base.

### Reglas de integridad

- No se puede eliminar físicamente una obra social que tenga pacientes asociados (`409`); se la da de baja lógica.
- No se puede eliminar físicamente un paciente con evoluciones o turnos registrados (`409`): un registro clínico no se borra.
- No se puede asignar a un paciente una obra social inexistente o dada de baja, ni diagnósticos inexistentes (`400`).

### Formato de errores

Todos los errores responden con el mismo formato. `details` aparece en los errores de validación, con los mensajes de cada campo:

```json
{ "success": false, "error": { "message": "Los datos enviados no son válidos", "details": { "name": ["El nombre es obligatorio"] } } }
```

| Código | Cuándo |
|---|---|
| `201` | Recurso creado |
| `204` | Baja física realizada |
| `400` | Datos inválidos, JSON mal formado, identificador inválido o regla de negocio incumplida |
| `401` | Operación que requiere sesión, sin sesión iniciada |
| `403` | Usuario sin el rol requerido |
| `404` | Recurso inexistente |
| `409` | Registro duplicado, turno superpuesto o baja física bloqueada por integridad |
