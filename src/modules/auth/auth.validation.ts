import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),

  email: z.string().trim().email("Please provide a valid email"),

  password: z.string().min(1, "Password is required"),

  role: z.enum(["attendee", "organizer"]).default("attendee"),
});

export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email("Please provide a valid email"),

  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;
