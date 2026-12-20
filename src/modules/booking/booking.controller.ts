import type { RequestHandler } from "express";

import { AppError } from "../../utils/app-error";
import { createBookingSchema } from "./booking.validation";

import {
  createBooking,
  getUserBookings,
  cancelBooking,
} from "./booking.service";

// POST /api/v1/bookings
export const createBookingController: RequestHandler = async (req, res) => {
  const user = req.user;

  if (!user) {
    throw new AppError(401, "Authentication required");
  }

  const validatedData = createBookingSchema.parse(req.body);

  const booking = await createBooking(validatedData, user.id, user.role);

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
};

// GET /api/v1/bookings
export const getUserBookingsController: RequestHandler = async (req, res) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError(401, "Authentication required");
  }

  const bookings = await getUserBookings(userId);

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};

// PATCH /api/v1/bookings/:id/cancel
export const cancelBookingController: RequestHandler = async (req, res) => {
  const bookingId = Number(req.params.id);

  if (
    !Number.isSafeInteger(bookingId) ||
    bookingId <= 0 ||
    bookingId > 2147483647
  ) {
    throw new AppError(400, "Invalid booking ID");
  }

  const userId = req.user?.id;

  if (!userId) {
    throw new AppError(401, "Authentication required");
  }

  const booking = await cancelBooking(bookingId, userId);

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
};
