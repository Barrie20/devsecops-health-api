# DevSecOps Health API

A production-grade health check microservice built with DevSecOps best practices.

## What This Does

Monitors the health of web services and APIs, providing:
- Real-time health status via REST API
- Response time tracking
- Configurable check intervals
- Security-hardened endpoints

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy environment variables
cp .env.example .env

# 3. Run in development mode
npm run dev

# 4. Test the health endpoint
curl http://localhost:3000/health
```

## Project Structure

```
src/
├── index.ts          # Application entry point
├── routes/           # API endpoint definitions
├── middleware/       # Security, logging, validation
├── services/        # Business logic
├── config/          # Environment and app configuration
└── types/           # TypeScript type definitions
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot-reload |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm start` | Run production build |
| `npm test` | Run tests with coverage |
| `npm run lint` | Check code style |
| `npm run security:audit` | Check dependencies for vulnerabilities |

## Security

This project follows DevSecOps principles:
- Input validation on all endpoints
- Rate limiting to prevent abuse
- Security headers (Helmet)
- No secrets in source code
- Dependency vulnerability scanning
- Container image scanning

## Tech Stack

- **Runtime:** Node.js 20+ with TypeScript
- **Framework:** Express.js
- **Testing:** Jest
- **Container:** Docker with multi-stage builds
- **CI/CD:** GitHub Actions
- **IaC:** Terraform
- **Security:** Trivy, npm audit, ESLint security plugins
