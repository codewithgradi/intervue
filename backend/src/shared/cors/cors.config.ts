import cors from "cors";
import type { RequestHandler } from "express";

const FRONTEND_URL=process.env.FRONTEND_URL;

export function createCorsMiddleware(
  extraOrigins: string[] = [],
): RequestHandler {
  const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:3000",
    FRONTEND_URL,
    
    ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL] : []),
    ...extraOrigins,
  ];

  return cors({
    origin(origin, callback) {
      // Allow requests with no origin (curl, Postman, health checks, same-origin)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });
}
