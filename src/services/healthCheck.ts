/**
 * Health Check Service — The "brain" of our application
 * 
 * WHAT THIS DOES:
 * Checks the health of various system components and returns
 * an overall status. Think of it as a doctor running diagnostics.
 * 
 * WHY SEPARATE FROM ROUTES?
 * "Separation of Concerns" — the route handles HTTP (request/response),
 * the service handles LOGIC (what does "healthy" mean?).
 * 
 * Benefits:
 * 1. You can test the logic WITHOUT making HTTP requests
 * 2. You can reuse this service in other contexts (CLI tool, cron job)
 * 3. If you switch from Express to Fastify, the service stays the same
 * 
 * REAL-WORLD AT AMAZON:
 * Each microservice checks:
 * - Can I reach the database?
 * - Can I reach the cache (Redis)?
 * - Is my memory usage below 90%?
 * - Can I reach downstream services I depend on?
 * If ANY check fails, the load balancer stops sending traffic to that instance.
 */

import { HealthStatus, ComponentHealth, HealthCheckResponse } from '../types';
import { config } from '../config';
import { logger } from '../config/logger';

// Track when the application started (for uptime calculation)
const startTime = Date.now();

/**
 * Check memory usage.
 * 
 * WHY: If a Node.js process uses too much memory, it will crash
 * with an "out of memory" error. We detect this BEFORE it happens.
 * 
 * THRESHOLDS:
 * - Below 70%: healthy (green)
 * - 70-90%: degraded (yellow) — investigate soon
 * - Above 90%: unhealthy (red) — about to crash
 */
function checkMemory(): ComponentHealth {
  const memUsage = process.memoryUsage();
  
  // heapUsed = memory actually used by your code
  // heapTotal = memory allocated by V8 (Node's JavaScript engine)
  const usedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
  const totalMB = Math.round(memUsage.heapTotal / 1024 / 1024);
  const usagePercent = Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100);

  let status: HealthStatus = 'healthy';
  if (usagePercent > 90) {
    status = 'unhealthy';
  } else if (usagePercent > 70) {
    status = 'degraded';
  }

  return {
    name: 'memory',
    status,
    message: `Heap: ${usedMB}MB / ${totalMB}MB (${usagePercent}%)`,
    lastChecked: new Date().toISOString(),
  };
}

/**
 * Check if the event loop is responsive.
 * 
 * WHAT IS THE EVENT LOOP?
 * Node.js processes one thing at a time (single-threaded). The "event loop"
 * is the mechanism that picks up the next task. If it's blocked (e.g., by
 * a heavy computation), your server stops responding to ALL requests.
 * 
 * HOW WE CHECK:
 * We measure how long a setTimeout(0) actually takes. If it takes > 100ms,
 * the event loop is congested (too much work queued up).
 * 
 * ANALOGY: Like checking if a highway is congested by measuring how long
 * it takes to drive 1 mile. Should be instant, but if there's traffic...
 */
function checkEventLoop(): Promise<ComponentHealth> {
  return new Promise((resolve) => {
    const start = Date.now();
    
    setTimeout(() => {
      const lag = Date.now() - start;
      
      let status: HealthStatus = 'healthy';
      if (lag > 100) {
        status = 'unhealthy';
      } else if (lag > 50) {
        status = 'degraded';
      }

      resolve({
        name: 'eventLoop',
        status,
        responseTimeMs: lag,
        message: `Event loop lag: ${lag}ms`,
        lastChecked: new Date().toISOString(),
      });
    }, 0);
  });
}

/**
 * Check uptime — how long has the process been running?
 * 
 * WHY: If a service keeps restarting (uptime is always < 60 seconds),
 * something is causing it to crash repeatedly. This is called a "crash loop."
 */
function checkUptime(): ComponentHealth {
  const uptimeSeconds = Math.round((Date.now() - startTime) / 1000);
  
  // If uptime is less than 60 seconds, it might be crash-looping
  const status: HealthStatus = uptimeSeconds < 60 ? 'degraded' : 'healthy';

  return {
    name: 'uptime',
    status,
    message: `Running for ${uptimeSeconds} seconds`,
    lastChecked: new Date().toISOString(),
  };
}

/**
 * MAIN FUNCTION: Perform all health checks and return overall status.
 * 
 * LOGIC:
 * - If ANY check is "unhealthy" → overall status is "unhealthy"
 * - If ANY check is "degraded" (but none unhealthy) → overall is "degraded"
 * - If ALL checks are "healthy" → overall is "healthy"
 * 
 * This is called "worst-case aggregation" — the overall health is only
 * as good as the weakest component.
 */
export async function performHealthCheck(): Promise<HealthCheckResponse> {
  const startCheck = Date.now();

  try {
    // Run all checks (some are async, so we use Promise.all for speed)
    const [eventLoopCheck] = await Promise.all([
      checkEventLoop(),
    ]);

    const checks: ComponentHealth[] = [
      checkMemory(),
      eventLoopCheck,
      checkUptime(),
    ];

    // Determine overall status (worst-case aggregation)
    let overallStatus: HealthStatus = 'healthy';
    
    if (checks.some(check => check.status === 'unhealthy')) {
      overallStatus = 'unhealthy';
    } else if (checks.some(check => check.status === 'degraded')) {
      overallStatus = 'degraded';
    }

    const response: HealthCheckResponse = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      uptime: Math.round((Date.now() - startTime) / 1000),
      environment: config.nodeEnv,
      checks,
    };

    // Log the health check result
    const duration = Date.now() - startCheck;
    logger.debug('Health check completed', {
      status: overallStatus,
      durationMs: duration,
      checks: checks.map(c => ({ name: c.name, status: c.status })),
    });

    return response;
  } catch (error) {
    // If the health check itself fails, that's definitely unhealthy!
    logger.error('Health check failed', { error: (error as Error).message });

    return {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      uptime: Math.round((Date.now() - startTime) / 1000),
      environment: config.nodeEnv,
      checks: [{
        name: 'self',
        status: 'unhealthy',
        message: 'Health check execution failed',
      }],
    };
  }
}
