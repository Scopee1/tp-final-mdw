import { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import * as appointmentsService from "../services/appointments.service.js";
import { handleKnownError, sendError } from "../lib/http-error.js";
import { DeleteQuery } from "../schemas/common.schema.js";
import {
  AvailabilityInput,
  CreateAppointmentInput,
  ListAppointmentsInput,
  UpdateAppointmentInput,
} from "../schemas/appointment.schema.js";

const NOT_FOUND = "Turno no encontrado";
const INVALID_ID = "El id enviado no es válido";

type AppointmentParams = { id: string };

export async function getAvailability(_req: Request, res: Response): Promise<void> {
  try {
    const input = res.locals.query as AvailabilityInput;
    res.status(200).json(await appointmentsService.getAvailability(input));
  } catch (error) {
    console.error("[appointments] error reading availability:", error);
    sendError(res, 500, "No se pudo obtener la disponibilidad");
  }
}

export async function listAppointments(_req: Request, res: Response): Promise<void> {
  try {
    const input = res.locals.query as ListAppointmentsInput;
    res.status(200).json(await appointmentsService.listAppointments(input));
  } catch (error) {
    console.error("[appointments] error listing:", error);
    sendError(res, 500, "No se pudieron obtener los turnos");
  }
}

export async function getAppointmentById(req: Request<AppointmentParams>, res: Response): Promise<void> {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    sendError(res, 400, INVALID_ID);
    return;
  }

  try {
    const appointment = await appointmentsService.findAppointmentById(id);
    if (!appointment) {
      sendError(res, 404, NOT_FOUND);
      return;
    }
    res.status(200).json(appointment);
  } catch (error) {
    console.error("[appointments] error fetching by id:", error);
    sendError(res, 500, "No se pudo obtener el turno");
  }
}

export async function createAppointment(req: Request<{}, {}, CreateAppointmentInput>, res: Response): Promise<void> {
  try {
    res.status(201).json(await appointmentsService.createAppointment(req.body));
  } catch (error) {
    if (handleKnownError(res, error)) return;
    console.error("[appointments] error creating:", error);
    sendError(res, 500, "No se pudo crear el turno");
  }
}

export async function updateAppointment(
  req: Request<AppointmentParams, {}, UpdateAppointmentInput>,
  res: Response
): Promise<void> {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    sendError(res, 400, INVALID_ID);
    return;
  }

  try {
    const appointment = await appointmentsService.updateAppointment(id, req.body);
    if (!appointment) {
      sendError(res, 404, NOT_FOUND);
      return;
    }
    res.status(200).json(appointment);
  } catch (error) {
    if (handleKnownError(res, error)) return;
    console.error("[appointments] error updating:", error);
    sendError(res, 500, "No se pudo editar el turno");
  }
}

// DELETE /:id -> cancela el turno (baja logica, 200). DELETE /:id?hard=true -> lo borra (204).
export async function deleteAppointment(req: Request<AppointmentParams>, res: Response): Promise<void> {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    sendError(res, 400, INVALID_ID);
    return;
  }
  const { hard } = res.locals.query as DeleteQuery;

  try {
    const appointment = hard
      ? await appointmentsService.deleteAppointment(id)
      : await appointmentsService.cancelAppointment(id);
    if (!appointment) {
      sendError(res, 404, NOT_FOUND);
      return;
    }
    if (hard) res.status(204).send();
    else res.status(200).json(appointment);
  } catch (error) {
    if (handleKnownError(res, error)) return;
    console.error("[appointments] error deleting:", error);
    sendError(res, 500, "No se pudo eliminar el turno");
  }
}
