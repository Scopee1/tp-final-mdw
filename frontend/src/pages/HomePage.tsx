import { AvailabilityCalendar } from "../features/appointments";
import { HealthInsuranceDirectory } from "../features/health-insurances";

export function HomePage() {
  return (
    <>
      <section className="hero">
        <h1>Consultorio de psiquiatría</h1>
        <p>Atención presencial y virtual. Consultá los turnos disponibles y las coberturas con las que trabajamos.</p>
      </section>
      <AvailabilityCalendar />
      <HealthInsuranceDirectory />
    </>
  );
}
