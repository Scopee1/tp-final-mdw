import { AvailabilityCalendar } from "../components/public/AvailabilityCalendar";
import { HealthInsuranceDirectory } from "../components/public/HealthInsuranceDirectory";

export const Home = () => (
  <div className="flex flex-col gap-14">
    <section className="rounded-3xl bg-gradient-to-br from-teal-700 to-teal-900 px-8 py-12 text-white">
      <h1 className="font-display text-4xl font-bold">Consultorio de psiquiatría</h1>
      <p className="mt-3 max-w-2xl text-teal-50">
        Atención presencial y virtual. Consultá los turnos disponibles y las coberturas con las que
        trabajamos.
      </p>
    </section>
    <AvailabilityCalendar />
    <HealthInsuranceDirectory />
  </div>
);
