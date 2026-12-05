import { useState } from "react";
import { Alert } from "../../shared/components/Alert";
import { Loader } from "../../shared/components/Loader";
import { PaginationControls } from "../../shared/components/PaginationControls";
import { getErrorMessage } from "../../shared/api/errors";
import { formatCurrency } from "../../shared/utils/format";
import { useListHealthInsurancesQuery } from "./healthInsurancesApi";
import { HEALTH_INSURANCE_TYPE_LABELS, HEALTH_INSURANCE_TYPES, type HealthInsuranceType } from "./types";

const PAGE_SIZE = 9;

export function HealthInsuranceDirectory() {
  const [page, setPage] = useState(1);
  const [type, setType] = useState<HealthInsuranceType | undefined>(undefined);
  const { data, isLoading, error } = useListHealthInsurancesQuery({ page, limit: PAGE_SIZE, type });

  function selectType(nextType: HealthInsuranceType | undefined) {
    setType(nextType);
    setPage(1);
  }

  return (
    <section className="directory" aria-labelledby="directory-title">
      <div className="section-header">
        <div>
          <h2 id="directory-title">Obras sociales y prepagas</h2>
          <p className="muted">Coberturas con las que trabaja el consultorio y el coseguro por consulta.</p>
        </div>
        <div className="chips" role="group" aria-label="Filtrar por tipo">
          <button type="button" className={`chip ${type === undefined ? "chip-active" : ""}`} onClick={() => selectType(undefined)}>
            Todas
          </button>
          {HEALTH_INSURANCE_TYPES.map((option) => (
            <button
              key={option}
              type="button"
              className={`chip ${type === option ? "chip-active" : ""}`}
              onClick={() => selectType(option)}
            >
              {HEALTH_INSURANCE_TYPE_LABELS[option]}
            </button>
          ))}
        </div>
      </div>

      {isLoading && <Loader />}
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {data && data.data.length === 0 && <p className="empty-state">Todavía no hay coberturas cargadas.</p>}

      <ul className="card-grid">
        {data?.data.map((item) => (
          <li key={item._id} className="card">
            <span className="badge">{HEALTH_INSURANCE_TYPE_LABELS[item.type]}</span>
            <h3>{item.name}</h3>
            <dl>
              <div>
                <dt>Coseguro</dt>
                <dd>{item.copayment === 0 ? "Sin coseguro" : formatCurrency(item.copayment)}</dd>
              </div>
              <div>
                <dt>Autorización previa</dt>
                <dd>{item.requiresAuthorization ? "Requerida" : "No requerida"}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>

      {data && <PaginationControls pagination={data.pagination} onPageChange={setPage} />}
    </section>
  );
}
