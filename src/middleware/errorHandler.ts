/**
 * Global Error Handler Middleware
 * 
 * WHAT THIS DOES:
 * Catches ANY unhandled error in the app and returns a safe, 
 * standardized error response.
 * 
 * WHY IT MATTERS:
 * Without this, when an error occurs:
 * - Express sends the full stack trace to the client (SECURITY RISK!)
 * - Attackers see your file paths, library versions, and internal logic
 * - The response format is inconsistent
 * 
 * SECURITY PRINCIPLE: "Fail Securely"
 * When something goes wrong, reveal as LITTLE as possible to the outside.
 * Log the full details internally, but show the user only a generic message.
 * 
 * REAL-WORLD EXAMPLE:
 * BAD (what Express does by default):
 *   { "error": "TypeError: Cannot read property 'id' of undefined\n    at /app/src/users.ts:42:15" }
 *   ↑ Attacker now knows: file structure, line numbers, that you use TypeScript
 * 
 * GOOD (what we do):
 *   { "error": { "code": "INTERNAL_ERROR", "message": "An unexpected error occurred" } }
 *   ↑ Attacker learns nothing useful
 */

import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { logger } from '../config/logger';
import { ErrorResponse } from '../types';

/**
 * Express error-handling middleware.
 * 
 * NOTE: Express identifies error handlers by having 4 parameters (err, req, res, next).
 * This is NOT optional — if you remove any parameter, Express won't recognize it
 * as an error handler. This is a common beginner mistake!
 */
export function globalErrorHandler(
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  // ─────────────────────────────────────────────
  // INTERNAL: Log the full error (for debugging)
  // ─────────────────────────────────────────────
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  // ─────────────────────────────────────────────
  // EXTERNAL: Send safe response to client
  // ─────────────────────────────────────────────
  const errorResponse: ErrorResponse = {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred. Please try again later.',
      // Only show details in development — NEVER in production
      ...(config.isProduction ? {} : { details: err.message }),
    },
    timestamp: new Date().toISOString(),
  };

  res.status(500).json(errorResponse);
}

/**
 * 404 Not Found Handler
 * 
 * Catches requests to routes that don't exist.
 * Must be registered AFTER all valid routes.
 */
export function notFoundHandler(req: Request, res: Response): void {
  logger.warn('Route not found', {
    method: req.method,
    path: req.path,
    ip: req.ip,
  });

  const errorResponse: ErrorResponse = {
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
    },
    timestamp: new Date().toISOString(),
  };

  res.status(404).json(errorResponse);
}
