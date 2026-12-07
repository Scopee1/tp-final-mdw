import { useState } from "react";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useSearchDiagnosesQuery } from "../../store/patientsApi";
import type { Diagnosis } from "../../types/patient";

const MIN_SEARCH_LENGTH = 2;

interface DiagnosisPickerProps {
  selected: Diagnosis[];
  onChange: (diagnoses: Diagnosis[]) => void;
  error?: string;
}

// Buscador sobre el catalogo DSM-5: los elegidos quedan como "chips" que se pueden quitar.
export const DiagnosisPicker = ({ selected, onChange, error }: DiagnosisPickerProps) => {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim());
  const shouldSearch = debouncedSearch.length >= MIN_SEARCH_LENGTH;
  const { data: results = [], isFetching } = useSearchDiagnosesQuery(debouncedSearch, {
    skip: !shouldSearch,
  });
  const selectedIds = new Set(selected.map((diagnosis) => diagnosis._id));
  const available = results.filter((diagnosis) => !selectedIds.has(diagnosis._id));

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="diagnosis-search" className="text-sm font-medium text-slate-700">
        Diagnósticos (DSM-5)
      </label>

      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {selected.map((diagnosis) => (
            <li
              key={diagnosis._id}
              className="flex items-center gap-1.5 rounded-full bg-teal-50 py-1 pr-1.5 pl-3 text-xs text-teal-800"
            >
              <strong>{diagnosis.code}</strong> {diagnosis.name}
              <button
                type="button"
                className="cursor-pointer rounded-full px-1.5 text-teal-700 hover:bg-teal-100"
                aria-label={`Quitar ${diagnosis.name}`}
                onClick={() => onChange(selected.filter((item) => item._id !== diagnosis._id))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <input
        id="diagnosis-search"
        type="search"
        className="input"
        placeholder="Buscar por código o nombre (ej.: F41, ansiedad)"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      {shouldSearch && (
        <ul
          className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white text-sm"
          aria-busy={isFetching}
        >
          {available.length === 0 && !isFetching && (
            <li className="px-3 py-2 text-slate-500">Sin resultados</li>
          )}
          {available.map((diagnosis) => (
            <li key={diagnosis._id}>
              <button
                type="button"
                className="w-full cursor-pointer px-3 py-2 text-left hover:bg-slate-50"
                onClick={() => {
                  onChange([...selected, diagnosis]);
                  setSearch("");
                }}
              >
                <strong>{diagnosis.code}</strong> {diagnosis.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};
