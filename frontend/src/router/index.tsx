import { createBrowserRouter } from "react-router";
import { AdminLayout } from "../layouts/AdminLayout";
import { Layout } from "../layouts/Layout";
import { ProtectedRoute } from "./ProtectedRoute";
import { Home } from "../pages/Home";
import { Login } from "../pages/Login";
import { Register } from "../pages/Register";
import { NotFound } from "../pages/NotFound";
import { Assistant } from "../pages/Assistant";
import { AdminHome } from "../pages/admin/AdminHome";
import { AdminAppointments } from "../pages/admin/AdminAppointments";
import { EditAppointment, NewAppointment } from "../pages/admin/AppointmentEditor";
import { AdminHealthInsurances } from "../pages/admin/AdminHealthInsurances";
import { EditHealthInsurance, NewHealthInsurance } from "../pages/admin/HealthInsuranceEditor";
import { AdminPatients } from "../pages/admin/AdminPatients";
import { EditPatient, NewPatient } from "../pages/admin/PatientEditor";
import { PatientDetail } from "../pages/admin/PatientDetail";
import { AdminUsers } from "../pages/admin/AdminUsers";

export const router = createBrowserRouter([
  { path: "/login", element: <Login /> },
  { path: "/register", element: <Register /> },
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      {
        // Cualquier usuario logueado: el backend decide que puede consultar segun el rol.
        element: <ProtectedRoute />,
        children: [{ path: "asistente", element: <Assistant /> }],
      },
      {
        // Sin sesion -> /login. Con sesion pero sin rol admin -> pantalla "Sin permisos".
        element: <ProtectedRoute roles={["admin"]} />,
        children: [
          {
            path: "admin",
            element: <AdminLayout />,
            children: [
              { index: true, element: <AdminHome /> },
              { path: "turnos", element: <AdminAppointments /> },
              { path: "turnos/nuevo", element: <NewAppointment /> },
              { path: "turnos/:id/editar", element: <EditAppointment /> },
              { path: "pacientes", element: <AdminPatients /> },
              { path: "pacientes/nuevo", element: <NewPatient /> },
              { path: "pacientes/:id", element: <PatientDetail /> },
              { path: "pacientes/:id/editar", element: <EditPatient /> },
              { path: "obras-sociales", element: <AdminHealthInsurances /> },
              { path: "obras-sociales/nueva", element: <NewHealthInsurance /> },
              { path: "obras-sociales/:id/editar", element: <EditHealthInsurance /> },
              { path: "usuarios", element: <AdminUsers /> },
            ],
          },
        ],
      },
      { path: "*", element: <NotFound /> },
    ],
  },
]);
