import { Router } from "express";

import { authenticate, authorizeRole } from "../../middleware/auth.middleware";

import {
  createEventController,
  getAllEventsController,
  getSingleEventController,
  updateEventController,
  deleteEventController,
} from "./event.controller";

const router = Router();

// Public routes
router.get("/", getAllEventsController);
router.get("/:id", getSingleEventController);

// Organizer-only routes
router.post(
  "/",
  authenticate,
  authorizeRole("organizer"),
  createEventController,
);

router.patch(
  "/:id",
  authenticate,
  authorizeRole("organizer"),
  updateEventController,
);

router.delete(
  "/:id",
  authenticate,
  authorizeRole("organizer"),
  deleteEventController,
);

export default router;
