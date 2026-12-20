import type { RequestHandler } from "express";

import { createEventSchema, updateEventSchema } from "./event.validation";
import {
  createEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
  updateEvent,
} from "./event.service";
import { AppError } from "../../utils/app-error";

export const createEventController: RequestHandler = async (req, res) => {
  const validatedData = createEventSchema.parse(req.body);
  const organizerId = req.user?.id;

  if (!organizerId) {
    throw new AppError(401, "Authentication required");
  }

  const event = await createEvent(validatedData, organizerId);

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
};

export const getAllEventsController: RequestHandler = async (req, res) => {
  const search =
    typeof req.query.search === "string" ? req.query.search : undefined;

  const events = await getAllEvents(search);

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};

export const getSingleEventController: RequestHandler = async (req, res) => {
  const eventId = Number(req.params.id);

  if (!Number.isSafeInteger(eventId) || eventId <= 0 || eventId > 2147483647) {
    throw new AppError(400, "Invalid event ID");
  }

  const event = await getEventById(eventId);

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};

export const updateEventController: RequestHandler = async (req, res) => {
  const eventId = Number(req.params.id);

  if (!Number.isSafeInteger(eventId) || eventId <= 0 || eventId > 2147483647) {
    throw new AppError(400, "Invalid event ID");
  }

  const existingEvent = await getEventById(eventId);

  if (!existingEvent) {
    throw new AppError(404, "Event not found");
  }

  if (req.user?.role !== "organizer") {
    throw new AppError(403, "Only organizers can update events");
  }

  const organizerId = req.user.id;

  const validatedData = updateEventSchema.parse(req.body);

  const event = await updateEvent(eventId, organizerId, validatedData);

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event,
  });
};

export const deleteEventController: RequestHandler = async (req, res) => {
  const eventId = Number(req.params.id);

  if (!Number.isSafeInteger(eventId) || eventId <= 0 || eventId > 2147483647) {
    throw new AppError(400, "Invalid event ID");
  }

  const existingEvent = await getEventById(eventId);

  if (!existingEvent) {
    throw new AppError(404, "Event not found");
  }

  if (req.user?.role !== "organizer") {
    throw new AppError(403, "Only organizers can delete events");
  }

  const organizerId = req.user.id;

  await deleteEvent(eventId, organizerId);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};
