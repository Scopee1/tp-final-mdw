import { Link } from "react-router";

export const Forbidden = () => (
  <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
    <p className="font-display text-6xl font-bold text-teal-700">403</p>
    <h1 className="text-2xl font-semibold text-slate-900">Acceso restringido</h1>
    <p className="text-slate-500">
      El panel es solo para el profesional del consultorio. Con tu usuario podés consultar los
      turnos y las coberturas.
    </p>
    <Link to="/" className="btn-secondary">
      Volver al inicio
    </Link>
  </div>
);
