import type { RequestHandler } from "express";

import { signupSchema } from "./auth.validation";
import { signupUser } from "./auth.service";

export const signupController: RequestHandler = async (req, res) => {
  // 1. Validate request body
  const validatedData = signupSchema.parse(req.body);

  // 2. Register user
  const user = await signupUser(validatedData);

  // 3. Send success response
  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user,
  });
};
