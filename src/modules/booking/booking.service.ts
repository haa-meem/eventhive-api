import { pool } from "../../config/db";
import { AppError } from "../../utils/app-error";
import type { CreateBookingInput } from "./booking.validation";

type UserRole = "attendee" | "organizer";

interface BookingRecord {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
  updated_at: Date;
}

interface UserBooking {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
}

// 1. Book Event Tickets
export const createBooking = async (
  bookingData: CreateBookingInput,
  userId: number,
  userRole: UserRole,
): Promise<BookingRecord> => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // Lock the event to prevent concurrent overselling.
    const eventResult = await client.query(
      `SELECT
        id,
        date,
        price,
        available_seats,
        organizer_id,
        (date <= NOW()) AS has_passed
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [bookingData.event_id],
    );

    const event = eventResult.rows[0] as
      | {
          id: number;
          date: Date;
          price: string;
          available_seats: number;
          organizer_id: number;
          has_passed: boolean;
        }
      | undefined;

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // An organizer cannot book their own event.
    if (userRole === "organizer" && event.organizer_id === userId) {
      throw new AppError(403, "Organizers cannot book their own events");
    }

    if (event.has_passed) {
      throw new AppError(400, "Cannot book a past event");
    }

    if (event.available_seats < bookingData.tickets_booked) {
      throw new AppError(400, "Not enough available seats");
    }

    // Decrease available seats.
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $2,
           updated_at = NOW()
       WHERE id = $1`,
      [bookingData.event_id, bookingData.tickets_booked],
    );

    // Calculate total_price in PostgreSQL using the current event price.
    const bookingResult = await client.query(
      `INSERT INTO bookings (
    event_id,
    attendee_id,
    tickets_booked,
    total_price,
    status
  )
  SELECT
    e.id,
    $2,
    $3::integer,
    e.price * ($3::integer)::numeric,
    'confirmed'
  FROM events e
  WHERE e.id = $1
  RETURNING
    id,
    event_id,
    attendee_id,
    tickets_booked,
    total_price,
    status,
    created_at,
    updated_at`,
      [bookingData.event_id, userId, bookingData.tickets_booked],
    );

    const booking = bookingResult.rows[0] as BookingRecord | undefined;

    if (!booking) {
      throw new Error("Booking creation failed");
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return booking;
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK").catch(() => undefined);
    }

    throw error;
  } finally {
    client.release();
  }
};

// 2. Get User's Own Bookings
export const getUserBookings = async (
  userId: number,
): Promise<UserBooking[]> => {
  const result = await pool.query(
    `SELECT
      b.id,
      json_build_object(
        'id', e.id,
        'title', e.title,
        'date', e.date,
        'location', e.location
      ) AS event,
      b.tickets_booked,
      b.total_price,
      b.status,
      b.created_at
    FROM bookings b
    INNER JOIN events e ON e.id = b.event_id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  return result.rows as UserBooking[];
};

// 3. Cancel Booking
export const cancelBooking = async (
  bookingId: number,
  userId: number,
): Promise<BookingRecord> => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // Find booking first to identify its event.
    const referenceResult = await client.query(
      "SELECT event_id FROM bookings WHERE id = $1",
      [bookingId],
    );

    const bookingReference = referenceResult.rows[0] as
      | { event_id: number }
      | undefined;

    if (!bookingReference) {
      throw new AppError(404, "Booking not found");
    }

    // Lock the event first; this keeps seat updates safe.
    const eventResult = await client.query(
      `SELECT
        id,
        (date <= NOW()) AS has_passed
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [bookingReference.event_id],
    );

    const event = eventResult.rows[0] as
      | { id: number; has_passed: boolean }
      | undefined;

    if (!event) {
      throw new AppError(404, "Booking not found");
    }

    // Lock and read the booking.
    const bookingResult = await client.query(
      `SELECT
        id,
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        status,
        created_at,
        updated_at
       FROM bookings
       WHERE id = $1
       AND event_id = $2
       FOR UPDATE`,
      [bookingId, bookingReference.event_id],
    );

    const booking = bookingResult.rows[0] as BookingRecord | undefined;

    if (!booking) {
      throw new AppError(404, "Booking not found");
    }

    if (booking.attendee_id !== userId) {
      throw new AppError(403, "You are not authorized to cancel this booking");
    }

    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    if (event.has_passed) {
      throw new AppError(400, "Cannot cancel a booking for a past event");
    }

    // Cancel the booking.
    const updatedResult = await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1
       RETURNING
         id,
         event_id,
         attendee_id,
         tickets_booked,
         total_price,
         status,
         created_at,
         updated_at`,
      [bookingId],
    );

    const cancelledBooking = updatedResult.rows[0] as BookingRecord | undefined;

    if (!cancelledBooking) {
      throw new Error("Booking cancellation failed");
    }

    // Restore the seats.
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $2,
           updated_at = NOW()
       WHERE id = $1`,
      [booking.event_id, booking.tickets_booked],
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return cancelledBooking;
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK").catch(() => undefined);
    }

    throw error;
  } finally {
    client.release();
  }
};
