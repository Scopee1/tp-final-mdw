import { IHealthInsurance } from "../src/models/HealthInsurance.js";

type SampleHealthInsurance = Omit<IHealthInsurance, "isActive" | "deactivatedAt"> & { isActive?: boolean };

export const SAMPLE_HEALTH_INSURANCES: SampleHealthInsurance[] = [
  {
    name: "OSDE",
    type: "prepaga",
    copayment: 0,
    requiresAuthorization: false,
    agreementDate: new Date("2023-03-01"),
    notes: "Planes 210 en adelante.",
  },
  {
    name: "Swiss Medical",
    type: "prepaga",
    copayment: 3500,
    requiresAuthorization: true,
    agreementDate: new Date("2024-02-15"),
    notes: "Pedir autorización online antes de la primera consulta.",
  },
  {
    name: "Galeno",
    type: "prepaga",
    copayment: 2500,
    requiresAuthorization: false,
    agreementDate: new Date("2024-07-01"),
    notes: "",
  },
  {
    name: "OSECAC",
    type: "obra_social",
    copayment: 1500,
    requiresAuthorization: true,
    agreementDate: new Date("2022-11-10"),
    notes: "Requiere orden médica de derivación.",
  },
  {
    name: "IOMA",
    type: "obra_social",
    copayment: 2000,
    requiresAuthorization: true,
    agreementDate: new Date("2023-08-20"),
    notes: "Solo afiliados de provincia de Buenos Aires.",
  },
  {
    name: "Medifé",
    type: "prepaga",
    copayment: 3000,
    requiresAuthorization: false,
    agreementDate: new Date("2021-05-05"),
    notes: "Convenio dado de baja: ya no se toman nuevos pacientes.",
    isActive: false,
  },
];
