/**
 * Application Entry Point — Where everything starts
 * 
 * THIS FILE'S JOB:
 * 1. Create the Express application
 * 2. Apply middleware (security, logging, error handling)
 * 3. Register routes
 * 4. Start listening for requests
 * 
 * ORDER MATTERS:
 * Middleware runs in the order it's registered. Think of it as a pipeline:
 * 
 *   Request → Security → Logging → Route Handler → Error Handler → Response
 * 
 * If you put the error handler BEFORE the routes, it won't catch route errors.
 * If you put security AFTER the routes, requests hit your code unprotected.
 * 
 * PRODUCTION PATTERN: "Graceful Shutdown"
 * When the server needs to stop (deploy, scaling down), we don't just kill it.
 * We stop accepting NEW requests, finish processing CURRENT requests, then exit.
 * This prevents users from seeing "connection reset" errors during deployments.
 */

import express from 'express';
import { config } from './config';
import { logger } from './config/logger';
import { applySecurityMiddleware } from './middleware/security';
import { requestLoggerMiddleware } from './middleware/requestLogger';
import { globalErrorHandler, notFoundHandler } from './middleware/errorHandler';
import { healthRouter } from './routes/health';

// ─────────────────────────────────────────────
// CREATE THE APP
// ─────────────────────────────────────────────
const app = express();

// ─────────────────────────────────────────────
// APPLY MIDDLEWARE (order matters!)
// ─────────────────────────────────────────────

// 1. Security first — protect every request
applySecurityMiddleware(app);

// 2. Request logging — track every request with unique ID
app.use(requestLoggerMiddleware);

// ─────────────────────────────────────────────
// REGISTER ROUTES
// ─────────────────────────────────────────────

// Root endpoint — simple "I'm alive" response
app.get('/', (_req, res) => {
  res.json({
    service: 'devsecops-health-api',
    version: '1.0.0',
    documentation: '/health',
  });
});

// Health check routes (/health, /ready)
app.use(healthRouter);

// ─────────────────────────────────────────────
// ERROR HANDLING (must be LAST)
// ─────────────────────────────────────────────

// 404 handler — catches requests to undefined routes
app.use(notFoundHandler);

// Global error handler — catches all unhandled errors
app.use(globalErrorHandler);

// ─────────────────────────────────────────────
// START THE SERVER
// ─────────────────────────────────────────────
const server = app.listen(config.port, () => {
  logger.info('Server started', {
    port: config.port,
    environment: config.nodeEnv,
    nodeVersion: process.version,
    pid: process.pid,
  });
  logger.info(`Health check available at: http://localhost:${config.port}/health`);
});

// ─────────────────────────────────────────────
// GRACEFUL SHUTDOWN
// ─────────────────────────────────────────────
/**
 * WHY GRACEFUL SHUTDOWN?
 * 
 * Without it: Server gets SIGTERM → immediately dies → users mid-request get errors
 * With it: Server gets SIGTERM → stops accepting new requests → finishes current ones → exits cleanly
 * 
 * WHEN DOES SIGTERM HAPPEN?
 * - Docker stopping a container
 * - Kubernetes scaling down pods
 * - AWS ECS replacing a task
 * - You pressing Ctrl+C in development
 * 
 * REAL-WORLD: At Google, every service MUST handle graceful shutdown.
 * It's part of their production readiness checklist.
 */
function gracefulShutdown(signal: string): void {
  logger.info(`${signal} received. Starting graceful shutdown...`);

  // Stop accepting new connections
  server.close(() => {
    logger.info('All connections closed. Process exiting.');
    process.exit(0);
  });

  // Force exit after 10 seconds if connections don't close
  // (prevents zombie processes that hang forever)
  setTimeout(() => {
    logger.error('Forced shutdown — connections did not close in time');
    process.exit(1);
  }, 10000);
}

// Listen for termination signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// ─────────────────────────────────────────────
// UNHANDLED ERRORS — Last line of defense
// ─────────────────────────────────────────────
/**
 * If a Promise rejects and nobody catches it, Node.js will crash.
 * These handlers log the error and exit gracefully instead of crashing silently.
 * 
 * IMPORTANT: In production, these should trigger an alert (PagerDuty, Slack).
 * An unhandled rejection means there's a bug in your error handling.
 */
process.on('unhandledRejection', (reason: unknown) => {
  logger.error('Unhandled Promise rejection', {
    reason: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : undefined,
  });
  // Don't exit — let the process continue but alert the team
});

process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught exception — process will exit', {
    error: error.message,
    stack: error.stack,
  });
  // For uncaught exceptions, we MUST exit — the process state is corrupted
  process.exit(1);
});

// Export for testing (supertest needs the app without starting the server)
export { app };
