import express, {
  type Application,
  type Request,
  type Response,
} from "express";

import authRouter from "./modules/auth/auth.route";
import { errorMiddleware } from "./middleware/error.middleware";

import eventRouter from "./modules/event/event.route";
import bookingRouter from "./modules/booking/booking.route";

const app: Application = express();

// Middleware
app.use(express.json());

// Root route
app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running",
  });
});

// API routes
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

// Centralized error handling
app.use(errorMiddleware);

export default app;
