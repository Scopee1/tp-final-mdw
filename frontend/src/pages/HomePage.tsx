import { HealthInsuranceDirectory } from "../features/health-insurances";

export function HomePage() {
  return (
    <>
      <section className="hero">
        <h1>Consultorio de psiquiatría</h1>
        <p>Atención presencial y virtual. Consultá las coberturas con las que trabajamos y los turnos disponibles.</p>
      </section>
      <HealthInsuranceDirectory />
    </>
  );
}
