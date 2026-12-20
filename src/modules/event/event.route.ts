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

// Authentication required.
// Role and ownership checks happen after event existence is verified.
router.patch("/:id", authenticate, updateEventController);

router.delete("/:id", authenticate, deleteEventController);

export default router;
