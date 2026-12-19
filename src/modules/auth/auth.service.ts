import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { pool } from "../../config/db";
import { env } from "../../config/env";
import { AppError } from "../../utils/app-error";

import type { SignupInput, LoginInput } from "./auth.validation";

interface SignupUser {
  id: number;
  name: string;
  email: string;
  role: "attendee" | "organizer";
  created_at: Date;
  updated_at: Date;
}

interface LoginUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: "attendee" | "organizer";
}

interface LoginResponseUser {
  id: number;
  name: string;
  email: string;
  role: "attendee" | "organizer";
}

//SIGNUP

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

//LOGIN

export const loginUser = async (
  loginData: LoginInput,
): Promise<{
  token: string;
  user: LoginResponseUser;
}> => {
  // 1. Find user by email
  const result = await pool.query(
    `SELECT id, name, email, password, role
     FROM users
     WHERE email = $1`,
    [loginData.email],
  );

  const user = result.rows[0] as LoginUser | undefined;

  // 2. Check if user exists
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  // 3. Compare password
  const isPasswordMatched = await bcrypt.compare(
    loginData.password,
    user.password,
  );

  if (!isPasswordMatched) {
    throw new AppError(401, "Invalid email or password");
  }

  // 4. Generate JWT
  const token = jwt.sign(
    {
      id: user.id,
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    },
  );

  // 5. Return token and safe user information
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};
