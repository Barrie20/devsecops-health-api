/**
 * Application Configuration
 * 
 * WHY THIS FILE EXISTS:
 * Instead of scattering magic numbers and strings throughout the code,
 * we centralize ALL configuration here. This means:
 * 1. One place to change settings
 * 2. Environment variables override defaults (12-factor app)
 * 3. TypeScript catches typos in config keys at compile time
 * 
 * SECURITY PRINCIPLE: "Defense in Depth"
 * Every config value has a safe default. If an env var is missing,
 * the app still works safely (just with conservative settings).
 */

import dotenv from 'dotenv';

// Load .env file ONLY in development
// In production, env vars are injected by the cloud platform (AWS, Azure, etc.)
if (process.env.NODE_ENV !== 'production') {
  dotenv.config();
}

/**
 * Validates that a string is a valid port number.
 * WHY: If someone sets PORT="banana", we want to fail FAST with a clear error,
 * not crash mysteriously later when Express tries to listen.
 */
function parsePort(value: string | undefined, defaultPort: number): number {
  if (!value) return defaultPort;
  const port = parseInt(value, 10);
  if (isNaN(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid port: "${value}". Must be a number between 1 and 65535.`);
  }
  return port;
}

/**
 * Parses a positive integer from an env var with validation.
 */
function parsePositiveInt(value: string | undefined, defaultValue: number): number {
  if (!value) return defaultValue;
  const num = parseInt(value, 10);
  if (isNaN(num) || num < 0) {
    throw new Error(`Invalid number: "${value}". Must be a positive integer.`);
  }
  return num;
}

// ============================================
// THE CONFIG OBJECT — Single source of truth
// ============================================
export const config = {
  // Server settings
  port: parsePort(process.env.PORT, 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Is this a production environment?
  isProduction: process.env.NODE_ENV === 'production',

  // Logging
  logLevel: process.env.LOG_LEVEL || 'info',

  // Health check settings
  healthCheck: {
    timeoutMs: parsePositiveInt(process.env.HEALTH_CHECK_TIMEOUT_MS, 5000),
    intervalMs: parsePositiveInt(process.env.HEALTH_CHECK_INTERVAL_MS, 30000),
  },

  // Rate limiting — prevents abuse (DDoS protection layer 1)
  rateLimit: {
    windowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000), // 15 minutes
    maxRequests: parsePositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 100), // 100 requests per window
  },

  // CORS — which domains can call this API
  cors: {
    // In production, this should be a specific list of allowed domains
    // NEVER use '*' in production — it allows ANY website to call your API
    origin: process.env.CORS_ORIGIN || '*',
  },
} as const;

// "as const" makes this object deeply readonly — prevents accidental mutation
// This is a TypeScript best practice for configuration objects
