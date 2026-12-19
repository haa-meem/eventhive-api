import { z } from "zod";

export const createBookingSchema = z
  .object({
    event_id: z.number().int().positive("Invalid event ID"),

    tickets_booked: z
      .number()
      .int()
      .positive("Tickets booked must be greater than zero"),
  })
  .strict();

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
