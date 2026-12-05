export function Loader({ label = "Cargando..." }: { label?: string }) {
  return (
    <p className="loader" role="status">
      {label}
    </p>
  );
}
