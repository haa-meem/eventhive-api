import { z } from "zod";

export const createEventSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),

  description: z.string().trim().min(1, "Description is required"),

  category: z.string().trim().min(1, "Category is required"),

  date: z.coerce.date(),

  location: z.string().trim().min(1, "Location is required"),

  total_seats: z
    .number()
    .int()
    .positive("Total seats must be greater than zero"),

  price: z.number().min(0, "Price cannot be negative"),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

export const updateEventSchema = createEventSchema
  .partial()
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided",
  });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;
