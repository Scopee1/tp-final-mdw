export const Loader = ({ label = "Cargando…" }: { label?: string }) => (
  <p role="status" className="py-12 text-center text-sm text-slate-500">
    {label}
  </p>
);
