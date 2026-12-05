import { Outlet } from "react-router";
import { AdminNav } from "../components/admin/AdminNav";

export const AdminLayout = () => (
  <div className="flex flex-col gap-8">
    <AdminNav />
    <Outlet />
  </div>
);
