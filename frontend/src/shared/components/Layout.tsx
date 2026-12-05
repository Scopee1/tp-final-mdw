import { Link, Outlet } from "react-router";

export function Layout() {
  return (
    <div className="layout">
      <header className="header">
        <Link to="/" className="brand">
          Mentora
        </Link>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
