import { useState } from "react";
import { useDebouncedValue } from "../../shared/hooks/useDebouncedValue";
import { useSearchDiagnosesQuery } from "./patientsApi";
import type { Diagnosis } from "./types";

interface DiagnosisPickerProps {
  selected: Diagnosis[];
  onChange: (diagnoses: Diagnosis[]) => void;
  error?: string;
}

export function DiagnosisPicker({ selected, onChange, error }: DiagnosisPickerProps) {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const { data: results = [], isFetching } = useSearchDiagnosesQuery(debouncedSearch, { skip: debouncedSearch.length < 2 });
  const selectedIds = new Set(selected.map((diagnosis) => diagnosis._id));
  const available = results.filter((diagnosis) => !selectedIds.has(diagnosis._id));

  return (
    <div className="field">
      <label htmlFor="diagnosis-search">Diagnósticos (DSM-5)</label>
      {selected.length > 0 && (
        <ul className="tag-list">
          {selected.map((diagnosis) => (
            <li key={diagnosis._id} className="tag">
              <strong>{diagnosis.code}</strong> {diagnosis.name}
              <button
                type="button"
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
        placeholder="Buscar por código o nombre (ej.: F41, ansiedad)"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {debouncedSearch.length >= 2 && (
        <ul className="suggestions" aria-busy={isFetching}>
          {available.length === 0 && !isFetching && <li className="muted">Sin resultados</li>}
          {available.map((diagnosis) => (
            <li key={diagnosis._id}>
              <button
                type="button"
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
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
