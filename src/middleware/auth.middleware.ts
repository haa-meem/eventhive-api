import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

import { env } from "../config/env";
import { AppError } from "../utils/app-error";

type UserRole = "attendee" | "organizer";

// Add user information to Express Request
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        role: UserRole;
      };
    }
  }
}

// Verify JWT and identify the logged-in user
export const authenticate: RequestHandler = (req, _res, next) => {
  // 1. Get authorization header
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    throw new AppError(401, "Authentication required");
  }

  // 2. Extract token
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : authHeader.trim();

  if (!token) {
    throw new AppError(401, "Authentication required");
  }

  // 3. Verify JWT
  let decoded: string | JwtPayload;

  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }

  // 4. Validate token payload
  if (
    typeof decoded === "string" ||
    typeof decoded.id !== "number" ||
    (decoded.role !== "attendee" && decoded.role !== "organizer")
  ) {
    throw new AppError(401, "Invalid token payload");
  }

  // 5. Attach user information to request
  req.user = {
    id: decoded.id,
    role: decoded.role,
  };

  next();
};

// Check user role
export const authorizeRole = (...allowedRoles: UserRole[]): RequestHandler => {
  return (req, _res, next) => {
    if (!req.user) {
      throw new AppError(401, "Authentication required");
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(403, "You are not authorized");
    }

    next();
  };
};
