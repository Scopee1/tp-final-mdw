import type { Pagination } from "../api/types";

interface PaginationControlsProps {
  pagination: Pagination;
  onPageChange: (page: number) => void;
}

export function PaginationControls({ pagination, onPageChange }: PaginationControlsProps) {
  const { page, totalPages, total } = pagination;
  if (total === 0) return null;

  return (
    <nav className="pagination" aria-label="Paginación">
      <button type="button" className="button button-ghost" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Anterior
      </button>
      <span>
        Página {page} de {totalPages} · {total} {total === 1 ? "resultado" : "resultados"}
      </span>
      <button
        type="button"
        className="button button-ghost"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Siguiente
      </button>
    </nav>
  );
}
