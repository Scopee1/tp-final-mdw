import type { Request, Response } from "express";
import { parseObjectId } from "../../utils/objectId.js";
import {
  availabilityQuerySchema,
  createAppointmentSchema,
  deleteAppointmentQuerySchema,
  listAppointmentsQuerySchema,
  updateAppointmentSchema,
} from "./appointment.schemas.js";
import * as service from "./appointment.service.js";

export async function availability(req: Request, res: Response): Promise<void> {
  res.json(await service.getAvailability(availabilityQuerySchema.parse(req.query)));
}

export async function list(req: Request, res: Response): Promise<void> {
  res.json(await service.listAppointments(listAppointmentsQuerySchema.parse(req.query)));
}

export async function getById(req: Request, res: Response): Promise<void> {
  res.json(await service.getAppointment(parseObjectId(req.params.id)));
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = createAppointmentSchema.parse(req.body);
  res.status(201).json(await service.createAppointment(input));
}

export async function update(req: Request, res: Response): Promise<void> {
  const id = parseObjectId(req.params.id);
  res.json(await service.updateAppointment(id, updateAppointmentSchema.parse(req.body)));
}

export async function remove(req: Request, res: Response): Promise<void> {
  const id = parseObjectId(req.params.id);
  const { hard } = deleteAppointmentQuerySchema.parse(req.query);

  if (hard) {
    await service.deleteAppointmentPermanently(id);
    res.status(204).end();
    return;
  }

  res.json(await service.cancelAppointment(id));
}
