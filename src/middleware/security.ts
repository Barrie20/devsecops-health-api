/**
 * Security Middleware — The "bulletproof vest" for our API
 * 
 * WHAT THIS DOES:
 * Sets HTTP security headers that protect against common web attacks.
 * These headers tell browsers: "Hey, enforce these security rules."
 * 
 * WHY IT MATTERS:
 * Without these headers, your API is vulnerable to:
 * - XSS (Cross-Site Scripting): Attackers inject malicious JavaScript
 * - Clickjacking: Your page is embedded in a malicious iframe
 * - MIME sniffing: Browser guesses file types incorrectly
 * - Information leakage: Server version exposed in headers
 * 
 * REAL-WORLD: Every request to Google.com includes 10+ security headers.
 * Run: curl -I https://google.com to see them yourself.
 */

import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { Express, Request, Response } from 'express';
import { config } from '../config';
import { logger } from '../config/logger';

/**
 * Apply all security middleware to the Express app.
 * 
 * ORDER MATTERS! Security middleware should run FIRST,
 * before any route handlers process the request.
 */
export function applySecurityMiddleware(app: Express): void {
  // ─────────────────────────────────────────────
  // 1. HELMET — Sets 11+ security headers at once
  // ─────────────────────────────────────────────
  // Think of it as putting on armor before going into battle.
  // One line of code, massive security improvement.
  app.use(helmet());

  // ─────────────────────────────────────────────
  // 2. CORS — Cross-Origin Resource Sharing
  // ─────────────────────────────────────────────
  // Controls which websites can call your API.
  // Without CORS, any website could make requests to your API
  // and potentially steal data from authenticated users.
  //
  // PRODUCTION RULE: NEVER use origin: '*' in production.
  // Always specify exact domains: ['https://myapp.com']
  app.use(cors({
    origin: config.cors.origin,
    methods: ['GET'],  // Health API only needs GET — minimize attack surface
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));

  // ─────────────────────────────────────────────
  // 3. RATE LIMITING — Prevents abuse/DDoS
  // ─────────────────────────────────────────────
  // Without this, an attacker could send 1 million requests/second
  // and crash your server. Rate limiting says: "Max 100 requests
  // per 15 minutes per IP address."
  //
  // REAL-WORLD: Twitter/X limits API calls to 15 requests per 15 min
  // on their free tier. Same concept.
  const limiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.maxRequests,
    // Return standard error format (matches our ErrorResponse type)
    message: {
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please try again later.',
      },
      timestamp: new Date().toISOString(),
    },
    // Use standard headers so clients know their limit status
    standardHeaders: true,  // Returns RateLimit-* headers
    legacyHeaders: false,   // Disable X-RateLimit-* (deprecated)
    // Log when someone hits the rate limit (potential attack?)
    handler: (req: Request, res: Response) => {
      logger.warn('Rate limit exceeded', {
        ip: req.ip,
        path: req.path,
        userAgent: req.get('user-agent') || 'unknown',
      });
      res.status(429).json({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please try again later.',
        },
        timestamp: new Date().toISOString(),
      });
    },
  });
  app.use(limiter);

  // ─────────────────────────────────────────────
  // 4. REMOVE X-POWERED-BY HEADER
  // ─────────────────────────────────────────────
  // By default, Express adds "X-Powered-By: Express" to every response.
  // This tells attackers exactly what framework you're using,
  // so they can look up known vulnerabilities for that version.
  // Helmet already does this, but we're explicit for clarity.
  app.disable('x-powered-by');

  // ─────────────────────────────────────────────
  // 5. REQUEST SIZE LIMIT
  // ─────────────────────────────────────────────
  // Prevents attackers from sending enormous payloads to crash your server.
  // Our health API doesn't accept bodies, but defense in depth!
  app.use(require('express').json({ limit: '1kb' }));

  logger.info('Security middleware applied', {
    cors: config.cors.origin,
    rateLimitWindow: `${config.rateLimit.windowMs / 1000}s`,
    rateLimitMax: config.rateLimit.maxRequests,
  });
}
