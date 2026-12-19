import { pool } from "../../config/db";
import type { CreateEventInput } from "./event.validation";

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
