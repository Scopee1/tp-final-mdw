import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { getAuthErrorMessage, loginSchema, useAuth, useLoginMutation, type LoginForm } from "../features/auth";
import { Alert } from "../shared/components/Alert";
import { FormField } from "../shared/components/FormField";

export function LoginPage() {
  const { isAuthenticated } = useAuth();
  const [login, { isLoading, error }] = useLoginMutation();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? "/";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginForm) {
    await login(values).unwrap();
    navigate(redirectTo, { replace: true });
  }

  if (isAuthenticated && !isLoading) return <Navigate to={redirectTo} replace />;

  return (
    <section className="auth-card">
      <h1>Iniciar sesión</h1>
      <form onSubmit={handleSubmit((values) => onSubmit(values).catch(() => undefined))} noValidate>
        {error && <Alert>{getAuthErrorMessage(error)}</Alert>}
        <FormField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <FormField
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <button type="submit" className="button button-primary button-block" disabled={isLoading}>
          {isLoading ? "Ingresando..." : "Ingresar"}
        </button>
      </form>
      <p className="auth-switch">
        ¿No tenés cuenta? <Link to="/register">Registrate</Link>
      </p>
    </section>
  );
}
