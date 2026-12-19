import type { RequestHandler } from "express";

import { signupSchema, loginSchema } from "./auth.validation";
import { signupUser, loginUser } from "./auth.service";

// Signup Controller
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

// Login Controller
export const loginController: RequestHandler = async (req, res) => {
  // 1. Validate request body
  const validatedData = loginSchema.parse(req.body);

  // 2. Login user
  const result = await loginUser(validatedData);

  // 3. Send success response
  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
};
