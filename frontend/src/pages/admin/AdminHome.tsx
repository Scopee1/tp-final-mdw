import { Link } from "react-router";
import { PageHeader } from "../../components/ui/PageHeader";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { todayClinicKey } from "../../lib/clinic-time";
import { useGetAppointmentsQuery } from "../../store/appointmentsApi";
import { useGetHealthInsurancesQuery } from "../../store/healthInsurancesApi";
import { useGetPatientsQuery } from "../../store/patientsApi";

const SummaryCard = ({
  label,
  value,
  to,
  linkLabel,
}: {
  label: string;
  value?: number;
  to: string;
  linkLabel: string;
}) => (
  <div className="flex flex-col gap-2 card">
    <p className="text-sm text-slate-500">{label}</p>
    <p className="font-display text-4xl font-bold text-slate-900">{value ?? "…"}</p>
    <Link to={to} className="text-sm font-medium text-teal-700 hover:underline">
      {linkLabel} →
    </Link>
  </div>
);

// Los totales salen de meta.total de cada listado (limit 1: no hace falta traer los datos).
export const AdminHome = () => {
  const { user } = useCurrentUser();
  const today = todayClinicKey();
  const { data: todayAppointments } = useGetAppointmentsQuery({ limit: 1, from: today, to: today });
  const { data: patients } = useGetPatientsQuery({ limit: 1 });
  const { data: healthInsurances } = useGetHealthInsurancesQuery({ limit: 1 });

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={`Hola, ${user?.name ?? ""}`}
        description="Gestioná los turnos, los pacientes y las coberturas del consultorio."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Turnos de hoy"
          value={todayAppointments?.meta.total}
          to="/admin/turnos"
          linkLabel="Ver agenda"
        />
        <SummaryCard
          label="Pacientes activos"
          value={patients?.meta.total}
          to="/admin/pacientes"
          linkLabel="Ver pacientes"
        />
        <SummaryCard
          label="Coberturas activas"
          value={healthInsurances?.meta.total}
          to="/admin/obras-sociales"
          linkLabel="Ver obras sociales"
        />
      </div>
    </div>
  );
};
