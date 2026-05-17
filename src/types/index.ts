/**
 * Type Definitions — The "blueprints" for our data
 * 
 * WHY TYPES MATTER:
 * Without types, you might write: response.status = "healty" (typo!)
 * With types, TypeScript says: "Error: 'healty' is not assignable to 
 * type 'healthy' | 'unhealthy' | 'degraded'"
 * 
 * The bug is caught BEFORE the code runs. In production, this typo
 * could cause a load balancer to think a healthy server is down.
 */

/**
 * Possible health statuses for a service.
 * 
 * - healthy:   Everything is working normally
 * - unhealthy: Something is broken, service cannot handle requests
 * - degraded:  Working but with reduced performance (e.g., high latency)
 */
export type HealthStatus = 'healthy' | 'unhealthy' | 'degraded';

/**
 * Health check response for an individual component.
 * 
 * Example: Checking if the database is reachable
 * {
 *   name: "database",
 *   status: "healthy",
 *   responseTimeMs: 12,
 *   message: "Connected to PostgreSQL"
 * }
 */
export interface ComponentHealth {
  name: string;
  status: HealthStatus;
  responseTimeMs?: number;
  message?: string;
  // Optional: when was this component last checked?
  lastChecked?: string;
}

/**
 * The full health check response returned by GET /health
 * 
 * Example response:
 * {
 *   status: "healthy",
 *   timestamp: "2026-03-15T10:30:00.000Z",
 *   version: "1.0.0",
 *   uptime: 86400,
 *   checks: [
 *     { name: "memory", status: "healthy", message: "Usage: 45%" },
 *     { name: "disk", status: "healthy", message: "Usage: 62%" }
 *   ]
 * }
 */
export interface HealthCheckResponse {
  status: HealthStatus;
  timestamp: string;
  version: string;
  uptime: number;          // Seconds since the app started
  environment: string;     // "development" or "production"
  checks: ComponentHealth[];
}

/**
 * Standard error response format.
 * 
 * WHY STANDARDIZE ERRORS?
 * If every endpoint returns errors differently, frontend developers
 * go crazy trying to handle them. One standard format = one error handler.
 * 
 * SECURITY NOTE: In production, we NEVER include stack traces or
 * internal details in error responses. Attackers use that info to
 * find vulnerabilities.
 */
export interface ErrorResponse {
  error: {
    code: string;          // Machine-readable: "RATE_LIMIT_EXCEEDED"
    message: string;       // Human-readable: "Too many requests"
    // Only included in development — NEVER in production
    details?: string;
  };
  timestamp: string;
}

/**
 * Request metadata for logging purposes.
 * We track this to detect abuse patterns and debug issues.
 */
export interface RequestMetadata {
  method: string;
  path: string;
  ip: string;
  userAgent: string;
  requestId: string;
  timestamp: string;
}
