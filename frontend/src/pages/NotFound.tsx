import { Link } from "react-router";

export const NotFound = () => (
  <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
    <p className="font-display text-6xl font-bold text-teal-700">404</p>
    <h1 className="text-2xl font-semibold text-slate-900">Página no encontrada</h1>
    <p className="text-slate-500">La dirección que buscás no existe.</p>
    <Link to="/" className="btn-secondary">
      Volver al inicio
    </Link>
  </div>
);
