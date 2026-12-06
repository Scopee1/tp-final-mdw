import { z } from "zod";

// El limite de largo no es estetico: cada caracter son tokens que gastan la cuota de Groq.
export const chatSchema = z.object({
  message: z.string().trim().min(1, "El mensaje es obligatorio").max(500, "El mensaje no puede superar 500 caracteres"),
});

export type ChatInput = z.infer<typeof chatSchema>;
