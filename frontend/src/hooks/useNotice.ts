import { useState } from "react";
import { useLocation } from "react-router";

export interface Notice {
  tone: "success" | "error";
  text: string;
}

// Mensaje de exito/error de los listados. Arranca con el que deja el editor al volver (navigate state).
export function useNotice() {
  const location = useLocation();
  const initialMessage = (location.state as { message?: string } | null)?.message;
  return useState<Notice | null>(initialMessage ? { tone: "success", text: initialMessage } : null);
}
