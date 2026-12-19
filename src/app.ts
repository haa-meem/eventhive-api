import express, {
  type Application,
  type Request,
  type Response,
} from "express";

import authRouter from "./modules/auth/auth.route";
import { errorMiddleware } from "./middleware/error.middleware";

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

// Centralized error handling
app.use(errorMiddleware);

export default app;
