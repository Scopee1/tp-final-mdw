import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router";
import { Brand } from "../components/Brand";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { signOut } from "../lib/auth-client";
import { ROLE_LABELS } from "../types/auth";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-1.5 text-sm font-medium transition ${
    isActive ? "bg-slate-100 text-slate-900" : "text-slate-500 hover:text-slate-900"
  }`;

const UserMenu = () => {
  const { user, role, isPending } = useCurrentUser();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
    navigate("/");
  };

  if (isPending) return <span className="h-8 w-24 animate-pulse rounded-md bg-slate-200" />;

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link to="/login" className="btn-secondary">
          Ingresar
        </Link>
        <Link to="/register" className="btn-primary hidden sm:inline-flex">
          Crear cuenta
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right sm:block">
        <p className="text-sm leading-tight font-medium">{user.name}</p>
        <p className="text-xs text-slate-500">{ROLE_LABELS[role]}</p>
      </div>
      <button type="button" className="btn-secondary" onClick={handleSignOut} disabled={signingOut}>
        {signingOut ? "Saliendo…" : "Salir"}
      </button>
    </div>
  );
};

export const Layout = () => {
  const { user, isAdmin } = useCurrentUser();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-xl">
              <Brand />
            </Link>
            <nav className="flex items-center gap-1">
              <NavLink to="/" end className={navLinkClass}>
                Inicio
              </NavLink>
              {user && (
                <NavLink to="/asistente" className={navLinkClass}>
                  Asistente
                </NavLink>
              )}
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  Panel
                </NavLink>
              )}
            </nav>
          </div>
          <UserMenu />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        Mentora · Trabajo práctico de Metodologías y Desarrollos Web
      </footer>
    </div>
  );
};
