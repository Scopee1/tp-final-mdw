import { Link } from "react-router";

export function ForbiddenPage() {
  return (
    <section className="empty-state">
      <h1>Acceso restringido</h1>
      <p>El panel de administración es exclusivo para profesionales con rol administrador.</p>
      <Link to="/" className="button button-primary">
        Volver al inicio
      </Link>
    </section>
  );
}
