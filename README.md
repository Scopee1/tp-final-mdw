# Mentora TP

Sistema de gestión para un consultorio de psiquiatría, desarrollado como Trabajo Práctico Final de **Metodologías y Desarrollos Web** (UAI, Turno Mañana, 2026).

## Descripción funcional

- **Vista pública:** cartilla de obras sociales y prepagas que atiende el consultorio, y calendario de turnos disponibles (solo se informa si el horario está libre u ocupado, nunca quién tiene el turno).
- **Panel de administración (rol `admin`, el profesional):** gestión de turnos, obras sociales, pacientes con su historia clínica y evoluciones por sesión.
- **Usuarios registrados (rol `user`):** pueden iniciar sesión y consultar la información pública, pero no acceden al panel de administración.

## Integrantes

| Integrante | Modelos a cargo |
|---|---|
| Agostino Scopetta | `healthInsurances` (obras sociales y prepagas), `appointments` (turnos) |

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Backend | Node.js, Express 5, TypeScript, Mongoose, Zod |
| Base de datos | MongoDB Atlas |
| Autenticación | Better Auth |
| Frontend | React 19, Vite, TypeScript, React Router, React Hook Form, Zod |
| Estado global | Redux Toolkit y RTK Query |
| Despliegue | Render (backend) y Vercel (frontend) |

## Arquitectura

Monorepo administrado con **pnpm workspaces**:

```
.
├── backend/    # API REST (Express + TypeScript + Mongoose)
│   └── src/
│       ├── auth/         # Configuración de Better Auth y roles
│       ├── config/       # Variables de entorno validadas y conexión a MongoDB
│       ├── middlewares/  # Manejo de errores, autenticación y autorización
│       └── utils/
└── frontend/   # SPA (React + Vite + TypeScript)
    └── src/
        ├── app/          # Store de Redux, hooks tipados y router
        ├── features/     # Un módulo por dominio (slices, endpoints RTK Query, componentes)
        ├── pages/
        └── shared/       # API base, componentes reutilizables
```

El frontend consume la API REST expuesta bajo `/api`. Las sesiones se manejan con cookies `httpOnly` emitidas por el backend.

## Requisitos previos

- [Node.js](https://nodejs.org/) 22 o superior
- [pnpm](https://pnpm.io/) 10 o superior
- Una base de datos en [MongoDB Atlas](https://www.mongodb.com/atlas) (el plan gratuito es suficiente)

## Instalación y ejecución local

1. Clonar el repositorio e instalar las dependencias:

   ```bash
   git clone <url-del-repositorio>
   cd tp-final-mdw
   pnpm install
   ```

2. Crear los archivos de entorno a partir de los ejemplos y completar los valores:

   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

3. Levantar el backend (http://localhost:4000):

   ```bash
   pnpm dev:backend
   ```

4. En otra terminal, levantar el frontend (http://localhost:5173):

   ```bash
   pnpm dev:frontend
   ```

## Autenticación y roles

La autenticación usa [Better Auth](https://www.better-auth.com/) con email y contraseña. Los usuarios, sesiones y cuentas se guardan en MongoDB (colecciones `user`, `session` y `account`), y la sesión viaja en una cookie `httpOnly`.

| Rol | Cómo se obtiene | Permisos |
|---|---|---|
| `user` | Por defecto, al registrarse | Consultar la información pública |
| `admin` | Con el script `admin:create` | Acceso al panel de administración y a todas las operaciones de escritura |

Las rutas protegidas usan dos middlewares: `requireAuth` responde **401** si no hay sesión y `requireRole("admin")` responde **403** si el rol no alcanza.

### Crear el usuario administrador

No existe registro público de administradores. Para crear uno, o promover un usuario existente:

```bash
cd backend
ADMIN_EMAIL=admin@ejemplo.com ADMIN_PASSWORD=<contraseña> ADMIN_NAME="Nombre" pnpm admin:create
```

El comando es idempotente: si el email ya existe, solo le asigna el rol `admin`.

### Cargar el catálogo de diagnósticos

```bash
cd backend
pnpm seed:diagnoses
```

## Variables de entorno

### Backend (`backend/.env`)

| Variable | Descripción | Ejemplo |
|---|---|---|
| `NODE_ENV` | Entorno de ejecución | `development` |
| `PORT` | Puerto HTTP de la API | `4000` |
| `MONGODB_URI` | Cadena de conexión de MongoDB Atlas | `mongodb+srv://...` |
| `FRONTEND_URL` | URL del frontend, usada para CORS y cookies | `http://localhost:5173` |
| `BETTER_AUTH_SECRET` | Secreto para firmar las sesiones (mínimo 32 caracteres) | `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | URL pública del backend | `http://localhost:4000` |

### Frontend (`frontend/.env`)

| Variable | Descripción | Ejemplo |
|---|---|---|
| `VITE_API_URL` | URL base de la API, sin `/api` | `http://localhost:4000` |

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/health` | Estado de la API |
| `POST` | `/api/auth/sign-up/email` | Registro (rol `user` por defecto) |
| `POST` | `/api/auth/sign-in/email` | Inicio de sesión |
| `POST` | `/api/auth/sign-out` | Cierre de sesión |
| `GET` | `/api/auth/get-session` | Sesión y usuario actual |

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

Catálogo de solo lectura basado en el DSM-5 (con códigos CIE-10-MC), con búsqueda por código, nombre o categoría (`?search=`). Se carga con `pnpm seed:diagnoses`.

### Reglas de integridad

- No se puede eliminar físicamente una obra social que tenga pacientes asociados (`409`); se la da de baja lógica.
- No se puede eliminar físicamente un paciente con evoluciones o turnos registrados (`409`): un registro clínico no se borra.
- No se puede asignar a un paciente una obra social inexistente o dada de baja, ni diagnósticos inexistentes (`400`).

### Códigos de respuesta

| Código | Cuándo |
|---|---|
| `201` | Recurso creado |
| `204` | Baja física realizada |
| `400` | Datos inválidos, JSON mal formado o identificador inválido |
| `401` | Operación que requiere sesión, sin sesión iniciada |
| `403` | Usuario sin el rol requerido |
| `404` | Recurso inexistente |
| `409` | Registro duplicado |
