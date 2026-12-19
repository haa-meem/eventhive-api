import bcrypt from "bcrypt";

import { pool } from "../../config/db";

import type { SignupInput } from "./auth.validation";
import { AppError } from "../../utils/app-error";

interface SignupUser {
  id: number;
  name: string;
  email: string;
  role: "attendee" | "organizer";
  created_at: Date;
  updated_at: Date;
}

export const signupUser = async (
  userData: SignupInput,
): Promise<SignupUser> => {
  // 1. Hashing the password
  const hashedPassword = await bcrypt.hash(userData.password, 10);

  try {
    // 2. Inserting user into database
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [userData.name, userData.email, hashedPassword, userData.role],
    );

    // 3. Returning registered user
    const user = result.rows[0] as SignupUser | undefined;

    if (!user) {
      throw new Error("User registration failed");
    }

    return user;
  } catch (error) {
    // 4. Handling duplicate email
    if (typeof error === "object" && error !== null) {
      const pgError = error as {
        code?: string;
        constraint?: string;
      };

      if (
        pgError.code === "23505" &&
        pgError.constraint === "users_email_key"
      ) {
        throw new AppError(409, "Email already exists");
      }
    }

    throw error;
  }
};
