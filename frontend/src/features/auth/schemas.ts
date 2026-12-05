import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 8;

const email = z.string().trim().min(1, "Ingresá tu email").pipe(z.email("Ingresá un email válido"));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Ingresá tu contraseña"),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Ingresá tu nombre (mínimo 2 caracteres)"),
    email,
    password: z
      .string()
      .min(1, "Ingresá una contraseña")
      .min(MIN_PASSWORD_LENGTH, `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`),
    confirmPassword: z.string().min(1, "Repetí la contraseña"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export type LoginForm = z.infer<typeof loginSchema>;
export type RegisterForm = z.infer<typeof registerSchema>;
