import type { ReactNode } from "react";

interface DataTableProps {
  columns: string[];
  isLoading: boolean;
  isEmpty: boolean;
  emptyMessage: string;
  isFetching?: boolean;
  children: ReactNode;
}

// Tabla de los listados del panel: encabezados, estado de carga y mensaje cuando no hay filas.
export const DataTable = ({
  columns,
  isLoading,
  isEmpty,
  emptyMessage,
  isFetching = false,
  children,
}: DataTableProps) => (
  <div
    className={`overflow-x-auto rounded-2xl border border-slate-200 bg-white transition-opacity ${isFetching ? "opacity-60" : ""}`}
  >
    <table className="w-full min-w-[720px] text-left text-sm whitespace-nowrap">
      <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
        <tr>
          {columns.map((column, index) => (
            <th
              key={column || index}
              className={`px-4 py-3 ${index === columns.length - 1 ? "text-right" : ""}`}
            >
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {isLoading && (
          <tr>
            <td colSpan={columns.length} className="px-4 py-8 text-center text-slate-500">
              Cargando…
            </td>
          </tr>
        )}
        {!isLoading && isEmpty && (
          <tr>
            <td colSpan={columns.length} className="px-4 py-8 text-center text-slate-500">
              {emptyMessage}
            </td>
          </tr>
        )}
        {children}
      </tbody>
    </table>
  </div>
);
