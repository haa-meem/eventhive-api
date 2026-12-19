import { Router } from "express";

import { authenticate, authorizeRole } from "../../middleware/auth.middleware";
import {
  createEventController,
  getAllEventsController,
  getSingleEventController,
} from "./event.controller";

const router = Router();

// Get All Events - Public
router.get("/", getAllEventsController);

// Get Single Event - Public
router.get("/:id", getSingleEventController);

// Create Event - Organizer only
router.post(
  "/",
  authenticate,
  authorizeRole("organizer"),
  createEventController,
);

export default router;
