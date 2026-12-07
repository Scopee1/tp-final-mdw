import type { ReactNode } from "react";

type AlertTone = "error" | "success" | "info";

const TONE_CLASSES: Record<AlertTone, string> = {
  error: "border-red-200 bg-red-50 text-red-800",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  info: "border-slate-200 bg-slate-50 text-slate-700",
};

export const Alert = ({ tone = "error", children }: { tone?: AlertTone; children: ReactNode }) => (
  <div
    role={tone === "error" ? "alert" : "status"}
    className={`rounded-lg border px-4 py-3 text-sm ${TONE_CLASSES[tone]}`}
  >
    {children}
  </div>
);
