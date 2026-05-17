/**
 * Request Logger Middleware
 * 
 * WHAT THIS DOES:
 * Logs every incoming request with a unique ID, timing, and metadata.
 * 
 * WHY IT MATTERS:
 * When something goes wrong at 3 AM and you're debugging, you need to
 * trace a single request through your entire system. The request ID
 * makes this possible.
 * 
 * REAL-WORLD SCENARIO:
 * A user reports: "I got an error at 2:47 AM."
 * Without request logging: You search through millions of log lines. Good luck.
 * With request logging: You search by timestamp + IP and find the exact request,
 * its ID, how long it took, and what went wrong.
 * 
 * At Amazon, every request gets a unique "X-Amzn-RequestId" header.
 * If you call AWS support, they ask for this ID to trace your exact request.
 */

import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { logger } from '../config/logger';

/**
 * Generates a unique request ID.
 * 
 * WHY crypto.randomUUID()?
 * - Globally unique (won't collide even across millions of requests)
 * - Built into Node.js (no extra dependency)
 * - Standard UUID v4 format that all tools understand
 */
function generateRequestId(): string {
  return crypto.randomUUID();
}

/**
 * Middleware that logs every request with timing information.
 * 
 * It runs BEFORE the route handler (logs "request started")
 * and AFTER the response is sent (logs "request completed" with duration).
 */
export function requestLoggerMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Generate unique ID for this request
  const requestId = generateRequestId();
  const startTime = Date.now();

  // Attach the request ID to the response header
  // So the client can reference it in bug reports
  res.setHeader('X-Request-Id', requestId);

  // Log the incoming request
  logger.info('Request received', {
    requestId,
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('user-agent') || 'unknown',
  });

  // When the response finishes, log the completion with timing
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const logData = {
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: duration,
    };

    // Log at different levels based on status code
    if (res.statusCode >= 500) {
      logger.error('Request failed (server error)', logData);
    } else if (res.statusCode >= 400) {
      logger.warn('Request failed (client error)', logData);
    } else {
      logger.info('Request completed', logData);
    }
  });

  // Pass control to the next middleware/route
  next();
}
