import { pool } from "../../config/db";
import { AppError } from "../../utils/app-error";
import type { CreateEventInput, UpdateEventInput } from "./event.validation";

interface CreatedEvent {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export const createEvent = async (
  eventData: CreateEventInput,
  organizerId: number,
): Promise<CreatedEvent> => {
  const result = await pool.query(
    `INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING
      id,
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id,
      created_at,
      updated_at`,
    [
      eventData.title,
      eventData.description,
      eventData.category,
      eventData.date,
      eventData.location,
      eventData.total_seats,
      eventData.price,
      organizerId,
    ],
  );

  const event = result.rows[0] as CreatedEvent | undefined;

  if (!event) {
    throw new Error("Event creation failed");
  }

  return event;
};

export const getAllEvents = async (
  search?: string,
): Promise<CreatedEvent[]> => {
  const normalizedSearch = search?.trim();
  const searchPattern = normalizedSearch ? `%${normalizedSearch}%` : null;

  const result = await pool.query(
    `SELECT
      id,
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id,
      created_at,
      updated_at
    FROM events
    WHERE (
      $1::text IS NULL
      OR title ILIKE $1
      OR description ILIKE $1
    )
    ORDER BY created_at DESC`,
    [searchPattern],
  );

  return result.rows as CreatedEvent[];
};

interface EventWithOrganizer extends CreatedEvent {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}

export const getEventById = async (
  eventId: number,
): Promise<EventWithOrganizer | null> => {
  const result = await pool.query(
    `SELECT
      e.id,
      e.title,
      e.description,
      e.category,
      e.date,
      e.location,
      e.total_seats,
      e.available_seats,
      e.price,
      e.organizer_id,
      e.created_at,
      e.updated_at,
      json_build_object(
        'id', u.id,
        'name', u.name,
        'email', u.email
      ) AS organizer
    FROM events e
    INNER JOIN users u ON u.id = e.organizer_id
    WHERE e.id = $1`,
    [eventId],
  );

  return (result.rows[0] as EventWithOrganizer | undefined) ?? null;
};

export const updateEvent = async (
  eventId: number,
  organizerId: number,
  updateData: UpdateEventInput,
): Promise<CreatedEvent> => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // Lock the event to prevent simultaneous booking/seat updates.
    const existingResult = await client.query(
      `SELECT organizer_id, total_seats
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId],
    );

    const existingEvent = existingResult.rows[0] as
      | { organizer_id: number; total_seats: number }
      | undefined;

    if (!existingEvent) {
      throw new AppError(404, "Event not found");
    }

    if (existingEvent.organizer_id !== organizerId) {
      throw new AppError(403, "You are not authorized to update this event");
    }

    // Only these database columns are allowed to be updated.
    const columnMap: Record<keyof UpdateEventInput, string> = {
      title: "title",
      description: "description",
      category: "category",
      date: "date",
      location: "location",
      total_seats: "total_seats",
      price: "price",
    };

    const setClauses: string[] = [];
    const values: (string | number | Date)[] = [];

    for (const [field, value] of Object.entries(updateData) as Array<
      [keyof UpdateEventInput, UpdateEventInput[keyof UpdateEventInput]]
    >) {
      if (value === undefined) continue;

      const column = columnMap[field];

      values.push(value);
      setClauses.push(`${column} = $${values.length}`);
    }

    // Recalculate available seats only when total_seats changes.
    if (updateData.total_seats !== undefined) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold_tickets
         FROM bookings
         WHERE event_id = $1
         AND status = 'confirmed'`,
        [eventId],
      );

      const soldTickets = Number(soldResult.rows[0]?.sold_tickets ?? 0);

      if (updateData.total_seats < soldTickets) {
        throw new AppError(
          400,
          "Total seats cannot be less than confirmed tickets sold",
        );
      }

      const newAvailableSeats = updateData.total_seats - soldTickets;

      values.push(newAvailableSeats);
      setClauses.push(`available_seats = $${values.length}`);
    }

    setClauses.push("updated_at = NOW()");

    values.push(eventId);

    const result = await client.query(
      `UPDATE events
       SET ${setClauses.join(", ")}
       WHERE id = $${values.length}
       RETURNING
         id,
         title,
         description,
         category,
         date,
         location,
         total_seats,
         available_seats,
         price,
         organizer_id,
         created_at,
         updated_at`,
      values,
    );

    const updatedEvent = result.rows[0] as CreatedEvent | undefined;

    if (!updatedEvent) {
      throw new AppError(404, "Event not found");
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return updatedEvent;
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK").catch(() => undefined);
    }

    throw error;
  } finally {
    client.release();
  }
};

export const deleteEvent = async (
  eventId: number,
  organizerId: number,
): Promise<void> => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // Check existence and lock the event first.
    const eventResult = await client.query(
      `SELECT organizer_id
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId],
    );

    const event = eventResult.rows[0] as { organizer_id: number } | undefined;

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // Check ownership after checking existence.
    if (event.organizer_id !== organizerId) {
      throw new AppError(403, "You are not authorized to delete this event");
    }

    // Confirmed bookings prevent event deletion.
    const bookingResult = await client.query(
      `SELECT COUNT(*)::int AS confirmed_count
       FROM bookings
       WHERE event_id = $1
       AND status = 'confirmed'`,
      [eventId],
    );

    const confirmedCount = Number(bookingResult.rows[0]?.confirmed_count ?? 0);

    if (confirmedCount > 0) {
      throw new AppError(400, "Cannot delete an event with confirmed bookings");
    }

    // Cancelled bookings are removed by ON DELETE CASCADE.
    await client.query("DELETE FROM events WHERE id = $1", [eventId]);

    await client.query("COMMIT");
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK").catch(() => undefined);
    }

    throw error;
  } finally {
    client.release();
  }
};
