// Cada rol recibe solo las herramientas que puede usar: el modelo no ve (ni gasta tokens en) las
// demas. Para sumar una capacidad: crear la tool y agregarla en la lista que corresponda.
import { getAvailabilityTool, listHealthInsurancesTool } from "./public.tools.js";
import { getPatientSummaryTool, getPracticeStatsTool, listAppointmentsTool, searchPatientsTool } from "./admin.tools.js";

export const publicTools = [listHealthInsurancesTool, getAvailabilityTool];

export const adminTools = [
  ...publicTools,
  getPracticeStatsTool,
  listAppointmentsTool,
  searchPatientsTool,
  getPatientSummaryTool,
];
