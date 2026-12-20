import { z } from "zod";

export const createEventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(255, "Title cannot exceed 255 characters"),

  description: z.string().trim().min(1, "Description is required"),

  category: z
    .string()
    .trim()
    .min(1, "Category is required")
    .max(100, "Category cannot exceed 100 characters"),

  date: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),

  location: z.string().trim().min(1, "Location is required"),

  total_seats: z
    .number()
    .int()
    .positive("Total seats must be greater than zero")
    .max(2147483647, "Total seats exceed the allowed limit"),

  price: z
    .number()
    .min(0, "Price cannot be negative")
    .max(99999999.99, "Price exceeds the allowed limit")
    .refine(
      (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8,
      "Price can have at most 2 decimal places",
    ),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

export const updateEventSchema = createEventSchema
  .partial()
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided",
  });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;
