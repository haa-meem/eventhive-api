import { z } from "zod";

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(255, "Name cannot exceed 255 characters"),

  email: z
    .string()
    .trim()
    .email("Please provide a valid email")
    .max(255, "Email cannot exceed 255 characters"),

  password: z
    .string()
    .min(1, "Password is required")
    .refine(
      (value) => Buffer.byteLength(value, "utf8") <= 72,
      "Password cannot exceed 72 bytes",
    ),

  role: z.enum(["attendee", "organizer"]).default("attendee"),
});

export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please provide a valid email")
    .max(255, "Email cannot exceed 255 characters"),

  password: z
    .string()
    .min(1, "Password is required")
    .refine(
      (value) => Buffer.byteLength(value, "utf8") <= 72,
      "Password cannot exceed 72 bytes",
    ),
});

export type LoginInput = z.infer<typeof loginSchema>;
