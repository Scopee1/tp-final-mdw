import { Link, NavLink, Outlet, useNavigate } from "react-router";
import { useAuth, useLogoutMutation } from "../../features/auth";

export function Layout() {
  const { user, isAdmin } = useAuth();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout().unwrap();
    navigate("/", { replace: true });
  }

  return (
    <div className="layout">
      <header className="header">
        <Link to="/" className="brand">
          Mentora
        </Link>
        <nav className="nav">
          <NavLink to="/" end>
            Inicio
          </NavLink>
          {isAdmin && <NavLink to="/admin">Panel</NavLink>}
          {user ? (
            <>
              <span className="nav-user">
                {user.name} <span className="badge">{user.role}</span>
              </span>
              <button type="button" className="button button-ghost" onClick={handleLogout} disabled={isLoggingOut}>
                Cerrar sesión
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Iniciar sesión</NavLink>
              <NavLink to="/register" className="button button-primary">
                Registrarse
              </NavLink>
            </>
          )}
        </nav>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
