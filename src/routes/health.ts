/**
 * Health Check Route — The API endpoint
 * 
 * WHAT THIS DOES:
 * Defines the GET /health endpoint that load balancers and monitoring
 * tools call to check if this service is alive.
 * 
 * ROUTE vs SERVICE:
 * - Route: Handles HTTP concerns (status codes, headers, request/response)
 * - Service: Handles business logic (what does "healthy" mean?)
 * 
 * WHY SEPARATE THEM?
 * If you want to check health from a CLI tool or a cron job,
 * you can call the service directly without needing HTTP.
 * 
 * HTTP STATUS CODES WE RETURN:
 * - 200 OK: Service is healthy (load balancer keeps sending traffic)
 * - 503 Service Unavailable: Service is unhealthy (load balancer stops traffic)
 * - 207 Multi-Status: Service is degraded (working but impaired)
 * 
 * INTERVIEW TIP:
 * "Why not always return 200 with the status in the body?"
 * Because load balancers (AWS ALB, nginx) check the HTTP status code,
 * not the response body. A 200 means "keep sending traffic here."
 * A 503 means "stop sending traffic, this instance is broken."
 */

import { Router, Request, Response } from 'express';
import { performHealthCheck } from '../services/healthCheck';
import { logger } from '../config/logger';

// Create a router (a mini-app that handles a group of related routes)
const healthRouter = Router();

/**
 * GET /health
 * 
 * Returns the current health status of the service.
 * 
 * Used by:
 * - Load balancers (AWS ALB, nginx) for routing decisions
 * - Kubernetes liveness/readiness probes
 * - Monitoring dashboards (Grafana, Datadog)
 * - On-call engineers debugging at 3 AM
 */
healthRouter.get('/health', async (_req: Request, res: Response) => {
  try {
    const healthResult = await performHealthCheck();

    // Map health status to HTTP status code
    // This is critical — load balancers use the status code, not the body
    let httpStatus: number;
    switch (healthResult.status) {
      case 'healthy':
        httpStatus = 200;  // All good, keep sending traffic
        break;
      case 'degraded':
        httpStatus = 207;  // Working but impaired
        break;
      case 'unhealthy':
        httpStatus = 503;  // Stop sending traffic!
        break;
      default:
        httpStatus = 500;  // Unknown state = assume broken
    }

    // Set cache headers — health status should NEVER be cached
    // If a CDN caches a "healthy" response, it might serve stale data
    // even after the service goes down
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');

    res.status(httpStatus).json(healthResult);
  } catch (error) {
    // If we can't even perform the health check, we're definitely unhealthy
    logger.error('Health endpoint error', { error: (error as Error).message });
    
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: 'Health check failed to execute',
    });
  }
});

/**
 * GET /ready
 * 
 * Readiness probe — "Is this service ready to accept traffic?"
 * 
 * DIFFERENCE FROM /health:
 * - /health = "Is the process alive?" (liveness)
 * - /ready = "Is the process ready to serve requests?" (readiness)
 * 
 * EXAMPLE: A service might be alive but NOT ready if:
 * - It's still loading configuration
 * - It's warming up caches
 * - It's waiting for a database connection
 * 
 * Kubernetes uses both:
 * - livenessProbe: /health → if fails, RESTART the container
 * - readinessProbe: /ready → if fails, STOP sending traffic (but don't restart)
 */
healthRouter.get('/ready', (_req: Request, res: Response) => {
  // For now, if we can respond, we're ready
  // In Phase 6, we'll add database connectivity checks here
  res.status(200).json({
    status: 'ready',
    timestamp: new Date().toISOString(),
  });
});

export { healthRouter };
