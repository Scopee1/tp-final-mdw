import { createBrowserRouter } from "react-router";
import { RequireAdmin } from "../features/auth";
import { AdminHomePage } from "../pages/admin/AdminHomePage";
import { AdminLayout } from "../pages/admin/AdminLayout";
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
        children: [{ index: true, element: <AdminHomePage /> }],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
