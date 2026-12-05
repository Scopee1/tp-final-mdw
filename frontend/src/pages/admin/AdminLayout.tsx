import { NavLink, Outlet } from "react-router";

export function AdminLayout() {
  return (
    <div className="admin">
      <aside className="admin-sidebar">
        <p className="admin-title">Panel de administración</p>
        <nav>
          <NavLink to="/admin" end>
            Resumen
          </NavLink>
          <NavLink to="/admin/turnos">Turnos</NavLink>
          <NavLink to="/admin/pacientes">Pacientes</NavLink>
          <NavLink to="/admin/obras-sociales">Obras sociales</NavLink>
        </nav>
      </aside>
      <section className="admin-content">
        <Outlet />
      </section>
    </div>
  );
}
