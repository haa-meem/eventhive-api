import express, {
  type Application,
  type Request,
  type Response,
} from "express";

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

export default app;
