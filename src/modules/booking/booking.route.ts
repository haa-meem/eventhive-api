import { Router } from "express";

import { authenticate } from "../../middleware/auth.middleware";

import {
  createBookingController,
  getUserBookingsController,
  cancelBookingController,
} from "./booking.controller";

const router = Router();

// Create booking - Any authenticated user
router.post("/", authenticate, createBookingController);

// Get current user's bookings
router.get("/", authenticate, getUserBookingsController);

// Cancel own booking
router.patch("/:id/cancel", authenticate, cancelBookingController);

export default router;
