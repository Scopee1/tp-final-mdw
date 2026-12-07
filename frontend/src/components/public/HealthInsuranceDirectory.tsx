import { useState } from "react";
import {
  HEALTH_INSURANCE_TYPE_LABELS,
  HEALTH_INSURANCE_TYPES,
} from "../../constants/healthInsurance";
import { DIRECTORY_PAGE_SIZE } from "../../constants/pagination";
import { errorMessage } from "../../lib/api";
import { formatCurrency } from "../../lib/format";
import { useGetHealthInsurancesQuery } from "../../store/healthInsurancesApi";
import type { HealthInsuranceType } from "../../types/healthInsurance";
import { Alert } from "../ui/Alert";
import { Loader } from "../ui/Loader";
import { Pagination } from "../ui/Pagination";

const chipClass = (active: boolean) =>
  `cursor-pointer rounded-full px-3 py-1.5 text-sm font-medium transition ${
    active
      ? "bg-teal-700 text-white"
      : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300"
  }`;

// Cartilla publica: solo coberturas activas (el back no devuelve las dadas de baja sin sesion de admin).
export const HealthInsuranceDirectory = () => {
  const [page, setPage] = useState(1);
  const [type, setType] = useState<HealthInsuranceType | undefined>(undefined);
  const { data, isLoading, error } = useGetHealthInsurancesQuery({
    page,
    limit: DIRECTORY_PAGE_SIZE,
    type,
  });

  const selectType = (nextType: HealthInsuranceType | undefined) => {
    setType(nextType);
    setPage(1);
  };

  return (
    <section className="flex flex-col gap-6" aria-labelledby="directory-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="directory-title" className="font-display text-2xl font-bold text-slate-900">
            Obras sociales y prepagas
          </h2>
          <p className="text-slate-500">
            Coberturas con las que trabaja el consultorio y el coseguro por consulta.
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por tipo">
          <button
            type="button"
            className={chipClass(type === undefined)}
            onClick={() => selectType(undefined)}
          >
            Todas
          </button>
          {HEALTH_INSURANCE_TYPES.map((option) => (
            <button
              key={option}
              type="button"
              className={chipClass(type === option)}
              onClick={() => selectType(option)}
            >
              {HEALTH_INSURANCE_TYPE_LABELS[option]}
            </button>
          ))}
        </div>
      </div>

      {isLoading && <Loader />}
      {error && <Alert>{errorMessage(error)}</Alert>}
      {data && data.data.length === 0 && (
        <p className="text-slate-500">Todavía no hay coberturas cargadas.</p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data?.data.map((item) => (
          <li key={item._id} className="flex flex-col gap-3 card">
            <span className="self-start rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800">
              {HEALTH_INSURANCE_TYPE_LABELS[item.type]}
            </span>
            <h3 className="text-lg font-semibold text-slate-900">{item.name}</h3>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-slate-500">Coseguro</dt>
                <dd className="font-medium">
                  {item.copayment === 0 ? "Sin coseguro" : formatCurrency(item.copayment)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Autorización previa</dt>
                <dd className="font-medium">
                  {item.requiresAuthorization ? "Requerida" : "No requerida"}
                </dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>

      <Pagination page={page} totalPages={data?.meta.totalPages ?? 0} onPageChange={setPage} />
    </section>
  );
};
