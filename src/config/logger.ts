/**
 * Structured Logger using Winston
 * 
 * WHY NOT console.log?
 * 
 * console.log("User logged in")           ← Useless in production
 * logger.info("User logged in", {userId})  ← Searchable, filterable, timestamped
 * 
 * REAL-WORLD SCENARIO:
 * At Netflix, when a service handles 100,000 requests/second, you can't
 * read logs line by line. You need structured JSON logs that tools like
 * CloudWatch, Splunk, or Datadog can search and alert on.
 * 
 * Example output in production (JSON):
 * {"level":"info","message":"Health check passed","timestamp":"2026-03-15T10:30:00Z","responseTime":45}
 * 
 * Example output in development (human-readable):
 * [2026-03-15 10:30:00] INFO: Health check passed (responseTime=45ms)
 */

import winston from 'winston';
import { config } from './index';

// Define log format for DEVELOPMENT (human-readable, colorized)
const devFormat = winston.format.combine(
  winston.format.colorize(),           // Colors: red for errors, yellow for warnings
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss',    // Human-readable timestamp
  }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    // Show extra data if present (like userId, responseTime, etc.)
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] ${level}: ${message}${metaStr}`;
  })
);

// Define log format for PRODUCTION (JSON — machine-parseable)
const prodFormat = winston.format.combine(
  winston.format.timestamp(),          // ISO 8601 timestamp
  winston.format.errors({ stack: true }), // Include stack traces for errors
  winston.format.json()                // Everything as JSON
);

/**
 * The logger instance — use this throughout the app.
 * 
 * Usage:
 *   import { logger } from '../config/logger';
 *   logger.info('Server started', { port: 3000 });
 *   logger.error('Database connection failed', { error: err.message });
 *   logger.warn('Rate limit approaching', { ip: req.ip, count: 95 });
 */
export const logger = winston.createLogger({
  // Log level from config (debug shows everything, error shows only errors)
  level: config.logLevel,

  // Use JSON in production, pretty-print in development
  format: config.isProduction ? prodFormat : devFormat,

  // Where logs go
  transports: [
    // Always log to console (stdout)
    // In containers, stdout is captured by the orchestrator (Docker, K8s)
    new winston.transports.Console(),
  ],

  // SECURITY: Don't crash the app if logging fails
  // (e.g., disk full, permission denied)
  exitOnError: false,
});

/**
 * SECURITY BEST PRACTICE: Never log sensitive data.
 * 
 * BAD:  logger.info('User login', { password: user.password });
 * GOOD: logger.info('User login', { userId: user.id });
 * 
 * BAD:  logger.info('API call', { headers: req.headers }); // may contain auth tokens
 * GOOD: logger.info('API call', { path: req.path, method: req.method });
 */
