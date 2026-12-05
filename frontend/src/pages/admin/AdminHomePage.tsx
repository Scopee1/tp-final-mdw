import { useAuth } from "../../features/auth";

export function AdminHomePage() {
  const { user } = useAuth();

  return (
    <>
      <h1>Hola, {user?.name}</h1>
      <p>Desde este panel vas a gestionar los turnos, las obras sociales y los pacientes del consultorio.</p>
    </>
  );
}
