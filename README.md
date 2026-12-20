# EventHive — Event & Ticket Booking API

EventHive is a RESTful backend API for managing events and booking event tickets. It supports attendee and organizer accounts, JWT-based authentication, role-based authorization, event management, and transactional ticket booking.

## Project Links

- **GitHub Repository:** https://github.com/haa-meem/eventhive-api
- **Live API:** https://eventhive-api-paxq.onrender.com/
- **Interview Video:** https://drive.google.com/file/d/1bN-LSzHKnZkdG-LsO0VPcS2zY4czoQu5/view?usp=drive_link

## Tech Stack

- Node.js (22 or 24)
- TypeScript
- Express 5
- PostgreSQL with the native `pg` package and connection pooling
- JSON Web Token (JWT)
- bcrypt for password hashing
- Zod for request validation

## Features

- User signup and login
- Two user roles: `attendee` and `organizer`
- JWT authentication and role-based access control
- Organizer event creation, update, and deletion
- Public event listing, search, and details
- Ticket booking with seat availability checks
- Transactional booking and cancellation to protect seat counts
- Centralized error handling
- Parameterized SQL queries

## Application Structure

The project follows a feature-based structure with route, controller, and service layers:

```text
src/
├── app.ts
├── server.ts
├── config/
│   ├── db.ts
│   └── env.ts
├── middleware/
│   ├── auth.middleware.ts
│   └── error.middleware.ts
├── utils/
│   └── app-error.ts
└── modules/
    ├── auth/
    │   ├── auth.route.ts
    │   ├── auth.controller.ts
    │   ├── auth.service.ts
    │   └── auth.validation.ts
    ├── event/
    │   ├── event.route.ts
    │   ├── event.controller.ts
    │   ├── event.service.ts
    │   └── event.validation.ts
    └── booking/
        ├── booking.route.ts
        ├── booking.controller.ts
        ├── booking.service.ts
        └── booking.validation.ts
```

## Getting Started

### Requirements

- Node.js 22 or 24
- npm
- A PostgreSQL database (the deployed project uses a hosted PostgreSQL database)

### Installation

```bash
git clone https://github.com/haa-meem/eventhive-api.git
cd eventhive-api
npm install
```

Create a `.env` file in the project root using `.env.example` as a template, then fill in your own database connection string and a strong JWT secret.

```bash
npm run dev
```

The development server starts on the port configured by `PORT` (8000 in the example below). On startup, the application connects to PostgreSQL and ensures the required tables exist.

### Available Scripts

| Command         | Purpose                                        |
| --------------- | ---------------------------------------------- |
| `npm run dev`   | Starts the development server with `tsx watch` |
| `npm run build` | Runs the TypeScript check (`tsc --noEmit`)     |
| `npm start`     | Starts the application with `tsx`              |

## Environment Variables

| Variable         | Description                                                         | Example                                                         |
| ---------------- | ------------------------------------------------------------------- | --------------------------------------------------------------- |
| `DATABASE_URL`   | PostgreSQL connection string                                        | `postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require` |
| `PORT`           | Server port                                                         | `8000`                                                          |
| `JWT_SECRET`     | Secret used to sign and verify JWTs; must be at least 32 characters | Use a private random secret                                     |
| `JWT_EXPIRES_IN` | JWT expiration duration                                             | `1d`                                                            |

Never commit your real `.env` file, database password, or JWT secret. The `.env` file is ignored by Git.

## API Documentation

### Base URLs

- **Local:** `http://localhost:8000/api/v1`
- **Deployed:** `https://eventhive-api-paxq.onrender.com/api/v1`

The root health endpoint is `GET https://eventhive-api-paxq.onrender.com/`.

### Authentication

Protected endpoints require a JWT in the `Authorization` header. Both formats are accepted:

```http
Authorization: Bearer <JWT_TOKEN>
```

or

```http
Authorization: <JWT_TOKEN>
```

The JWT payload contains the user's `id` and `role`.

- Missing, malformed, invalid, or expired token: `401 Unauthorized`
- Valid token without the required role/permission: `403 Forbidden`
- Public endpoints do not require a token.

### Standard Response Format

Successful response:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Error response:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "field_name",
      "message": "Error description"
    }
  ]
}
```

The `errors` array is included for validation errors when applicable. Unexpected server errors return a generic message; raw SQL errors and stack traces are not sent to clients.

### Endpoint Summary

|   # | Method   | Endpoint               | Access                                |
| --: | -------- | ---------------------- | ------------------------------------- |
|   1 | `POST`   | `/auth/signup`         | Public                                |
|   2 | `POST`   | `/auth/login`          | Public                                |
|   3 | `POST`   | `/events`              | Organizer                             |
|   4 | `GET`    | `/events`              | Public                                |
|   5 | `GET`    | `/events/:id`          | Public                                |
|   6 | `PATCH`  | `/events/:id`          | Owner organizer                       |
|   7 | `DELETE` | `/events/:id`          | Owner organizer                       |
|   8 | `POST`   | `/bookings`            | Authenticated user                    |
|   9 | `GET`    | `/bookings`            | Authenticated user; own bookings only |
|  10 | `PATCH`  | `/bookings/:id/cancel` | Booking owner                         |

### 1. User Signup

`POST /auth/signup`

Public endpoint. The `role` field is optional and defaults to `attendee`.

Request body:

```json
{
  "name": "Al Hamra",
  "email": "alhamrahaameem@gmail.com",
  "password": "password123",
  "role": "organizer"
}
```

Allowed roles: `attendee`, `organizer`.

Success: `201 Created`. Returns the new user's `id`, `name`, `email`, `role`, `created_at`, and `updated_at`. The password is never returned.

Possible errors: `400` validation error, `409` email already exists.

### 2. User Login

`POST /auth/login`

Public endpoint.

Request body:

```json
{
  "email": "alhamrahaameem@gmail.com",
  "password": "password123"
}
```

Success: `200 OK`. Returns a JWT token and safe user information (`id`, `name`, `email`, `role`).

Possible errors: `400` validation error, `401` invalid email or password. The same message is used for an unknown email and an incorrect password.

### 3. Create Event

`POST /events`

Access: authenticated `organizer` only.

Request body:

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "A technical event about advanced TypeScript patterns.",
  "category": "tech",
  "date": "2026-12-25T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.0
}
```

The `organizer_id` is taken from the authenticated user's token, not from the request body. `available_seats` is initialized to `total_seats`.

Success: `201 Created` with the created event. Possible errors: `400` validation error, `401` missing/invalid token, `403` user is not an organizer.

### 4. Get All Events

`GET /events`

Public endpoint. Returns events newest first (`created_at DESC`).

Optional search query:

```http
GET /events?search=TypeScript
```

Search uses case-insensitive partial matching against event title and description.

Success: `200 OK`. If there are no matching events, `data` is an empty array.

### 5. Get Single Event

`GET /events/:id`

Public endpoint.

Example:

```http
GET /events/1
```

Success: `200 OK`. Returns the complete event details and a nested `organizer` object containing only `id`, `name`, and `email`. Password information is never exposed.

Possible errors: `400` invalid event ID, `404` event not found.

### 6. Update Event

`PATCH /events/:id`

Access: authenticated organizer who owns the event.

Send one or more of the following fields. Only supplied fields are updated:

```json
{
  "title": "Updated Event Title",
  "price": 1800.0,
  "total_seats": 60
}
```

Allowed fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

At least one allowed field is required. If `total_seats` changes, the API counts confirmed tickets already sold and recalculates `available_seats`. The update is rejected if the new capacity is lower than the number of confirmed tickets sold. Changing the event price does not change the total price of existing bookings.

Possible errors: `400` invalid input or capacity below tickets sold, `401` missing/invalid token, `403` insufficient permission or not the owner, `404` event not found.

### 7. Delete Event

`DELETE /events/:id`

Access: authenticated organizer who owns the event.

An event cannot be deleted while it has confirmed bookings. Cancelled bookings are removed through the database's cascade rule when the event is deleted.

Success: `200 OK` with `data: null`.

Possible errors: `400` event has confirmed bookings, `401` missing/invalid token, `403` insufficient permission or not the owner, `404` event not found.

### 8. Create Booking

`POST /bookings`

Access: any authenticated user (`attendee` or `organizer`). An organizer cannot book their own event.

Request body:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

The API checks that the event exists, has not passed, and has enough available seats. The total price is calculated using the event's current price. Seat deduction and booking creation run inside a database transaction with a row lock to prevent overselling.

Success: `201 Created` with the booking record (`id`, `event_id`, `attendee_id`, `tickets_booked`, `total_price`, `status`, `created_at`, `updated_at`).

Possible errors: `400` invalid input, past event, or insufficient seats; `401` missing/invalid token; `403` organizer attempting to book their own event; `404` event not found.

### 9. Get My Bookings

`GET /bookings`

Access: any authenticated user.

Returns only bookings belonging to the authenticated user, newest first. Each booking includes nested event information: `id`, `title`, `date`, and `location`.

Success: `200 OK`. If the user has no bookings, `data` is an empty array.

### 10. Cancel Booking

`PATCH /bookings/:id/cancel`

Access: authenticated owner of the booking.

Example:

```http
PATCH /bookings/1/cancel
```

The API checks that the booking exists and belongs to the authenticated user. An already-cancelled booking cannot be cancelled again. A booking for an event that has already passed cannot be cancelled. Cancellation and seat restoration run atomically inside a database transaction.

Success: `200 OK` with the updated booking record.

Possible errors: `400` event has passed, `401` missing/invalid token, `403` booking belongs to another user, `404` booking not found, `409` booking is already cancelled.

## Database Overview

The application uses PostgreSQL with three main tables:

- **users:** account details, unique email, hashed password, and role (`attendee` or `organizer`).
- **events:** event information, seat capacity, available seats, price, and organizer reference.
- **bookings:** attendee, event, ticket quantity, total price, and booking status (`confirmed` or `cancelled`).

The schema uses primary keys, foreign keys, unique constraints, `NOT NULL` constraints, and `CHECK` constraints to protect data integrity. Booking creation and cancellation use transactions so booking records and seat counts remain consistent.

## Deployment

The API is deployed on Render and uses a hosted PostgreSQL database. Configure the environment variables in the hosting service rather than committing secrets to the repository.

---

## Interview Video Submission

**Selected questions:**

- Role-Based Authorization (RBAC)
- SQL Injection and Parameterized Queries

**Video URL:** https://drive.google.com/file/d/1bN-LSzHKnZkdG-LsO0VPcS2zY4czoQu5/view?usp=drive_link
