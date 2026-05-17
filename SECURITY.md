# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.x.x   | :white_check_mark: |

## Reporting a Vulnerability

If you discover a security vulnerability, please report it responsibly:

1. **DO NOT** open a public GitHub issue for security vulnerabilities.
2. Email: security@example.com (replace with your actual security contact)
3. Include:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

## Response Timeline

- **Acknowledgment:** Within 48 hours
- **Initial Assessment:** Within 5 business days
- **Fix Release:** Within 30 days for critical issues

## Security Practices

This project follows these security practices:
- All dependencies are regularly audited (`npm audit`)
- Container images are scanned with Trivy
- SAST (Static Application Security Testing) runs on every PR
- Secrets are never stored in source code
- All inputs are validated and sanitized
- Rate limiting is enforced on all endpoints
