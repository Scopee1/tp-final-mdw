import { NavLink } from "react-router";

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `border-b-2 px-1 pb-2 text-sm font-medium transition ${
    isActive
      ? "border-teal-700 text-slate-900"
      : "border-transparent text-slate-500 hover:text-slate-900"
  }`;

export const AdminNav = () => (
  <nav
    className="flex gap-6 overflow-x-auto border-b border-slate-200"
    aria-label="Secciones de administración"
  >
    <NavLink to="/admin" end className={tabClass}>
      Resumen
    </NavLink>
    <NavLink to="/admin/turnos" className={tabClass}>
      Turnos
    </NavLink>
    <NavLink to="/admin/pacientes" className={tabClass}>
      Pacientes
    </NavLink>
    <NavLink to="/admin/obras-sociales" className={tabClass}>
      Obras sociales
    </NavLink>
    <NavLink to="/admin/usuarios" className={tabClass}>
      Usuarios
    </NavLink>
  </nav>
);
