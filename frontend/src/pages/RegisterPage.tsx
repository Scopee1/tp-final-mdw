import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate } from "react-router";
import { getAuthErrorMessage, registerSchema, useAuth, useRegisterMutation, type RegisterForm } from "../features/auth";
import { Alert } from "../shared/components/Alert";
import { FormField } from "../shared/components/FormField";

export function RegisterPage() {
  const { isAuthenticated } = useAuth();
  const [registerUser, { isLoading, error }] = useRegisterMutation();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  async function onSubmit({ name, email, password }: RegisterForm) {
    await registerUser({ name, email, password }).unwrap();
    navigate("/", { replace: true });
  }

  if (isAuthenticated && !isLoading) return <Navigate to="/" replace />;

  return (
    <section className="auth-card">
      <h1>Crear cuenta</h1>
      <form onSubmit={handleSubmit((values) => onSubmit(values).catch(() => undefined))} noValidate>
        {error && <Alert>{getAuthErrorMessage(error)}</Alert>}
        <FormField label="Nombre" autoComplete="name" error={errors.name?.message} {...register("name")} />
        <FormField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <FormField
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <FormField
          label="Repetir contraseña"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <button type="submit" className="button button-primary button-block" disabled={isLoading}>
          {isLoading ? "Creando cuenta..." : "Registrarme"}
        </button>
      </form>
      <p className="auth-switch">
        ¿Ya tenés cuenta? <Link to="/login">Iniciá sesión</Link>
      </p>
    </section>
  );
}
