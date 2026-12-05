import { createBrowserRouter } from "react-router";
import { RequireAdmin } from "../features/auth";
import { AppointmentCreatePage } from "../pages/admin/appointments/AppointmentCreatePage";
import { AppointmentEditPage } from "../pages/admin/appointments/AppointmentEditPage";
import { AppointmentsAdminPage } from "../pages/admin/appointments/AppointmentsAdminPage";
import { AdminHomePage } from "../pages/admin/AdminHomePage";
import { AdminLayout } from "../pages/admin/AdminLayout";
import { HealthInsuranceCreatePage } from "../pages/admin/health-insurances/HealthInsuranceCreatePage";
import { HealthInsuranceEditPage } from "../pages/admin/health-insurances/HealthInsuranceEditPage";
import { HealthInsurancesAdminPage } from "../pages/admin/health-insurances/HealthInsurancesAdminPage";
import { PatientCreatePage } from "../pages/admin/patients/PatientCreatePage";
import { PatientDetailPage } from "../pages/admin/patients/PatientDetailPage";
import { PatientEditPage } from "../pages/admin/patients/PatientEditPage";
import { PatientsAdminPage } from "../pages/admin/patients/PatientsAdminPage";
import { HomePage } from "../pages/HomePage";
import { LoginPage } from "../pages/LoginPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { RegisterPage } from "../pages/RegisterPage";
import { Layout } from "../shared/components/Layout";

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "login", element: <LoginPage /> },
      { path: "register", element: <RegisterPage /> },
      {
        path: "admin",
        element: (
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        ),
        children: [
          { index: true, element: <AdminHomePage /> },
          {
            path: "turnos",
            children: [
              { index: true, element: <AppointmentsAdminPage /> },
              { path: "nuevo", element: <AppointmentCreatePage /> },
              { path: ":id/editar", element: <AppointmentEditPage /> },
            ],
          },
          {
            path: "obras-sociales",
            children: [
              { index: true, element: <HealthInsurancesAdminPage /> },
              { path: "nueva", element: <HealthInsuranceCreatePage /> },
              { path: ":id/editar", element: <HealthInsuranceEditPage /> },
            ],
          },
          {
            path: "pacientes",
            children: [
              { index: true, element: <PatientsAdminPage /> },
              { path: "nuevo", element: <PatientCreatePage /> },
              { path: ":id", element: <PatientDetailPage /> },
              { path: ":id/editar", element: <PatientEditPage /> },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
