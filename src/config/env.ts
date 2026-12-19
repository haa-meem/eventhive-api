import dotenv from "dotenv";
import path from "node:path";
import { z } from "zod";
import type { SignOptions } from "jsonwebtoken";

// Load environment variables
dotenv.config({
  path: path.resolve(process.cwd(), ".env"),
});

// Validate environment variables
const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),

  JWT_EXPIRES_IN: z
    .string()
    .regex(/^\d+(s|m|h|d|w|y)$/, "Invalid JWT_EXPIRES_IN format"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const errors = parsedEnv.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join(", ");

  throw new Error(`Environment configuration error: ${errors}`);
}

// Export validated configuration
export const env = {
  databaseUrl: parsedEnv.data.DATABASE_URL,
  port: parsedEnv.data.PORT,
  jwtSecret: parsedEnv.data.JWT_SECRET,
  jwtExpiresIn: parsedEnv.data.JWT_EXPIRES_IN as NonNullable<
    SignOptions["expiresIn"]
  >,
};
