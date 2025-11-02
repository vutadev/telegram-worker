# Add API Token Authentication

## Why

The worker currently has no authentication mechanism, allowing anyone with the worker URL to send messages and manage profiles. This poses significant security risks for production deployments and could lead to abuse, unauthorized access, and uncontrolled usage of the Telegram Bot API.

## What Changes

- Add API token validation middleware to protect all worker endpoints
- Require Bearer token in `Authorization` header for all requests (except OPTIONS for CORS)
- Return generic 401 Unauthorized response for missing or invalid tokens
- Store API token securely using Cloudflare Secrets
- Update environment configuration to require API_TOKEN secret
- Add documentation for setting up and using API tokens

## Impact

- **Affected specs**:
  - `api-authentication` (new capability)
- **Affected code**:
  - `src/index.ts` - Add authentication middleware before request routing
  - `src/middleware/auth.ts` - New file for authentication logic
  - `src/types.ts` - Add API_TOKEN to Env interface
  - `src/utils/response.ts` - Add 401 unauthorized response helper
  - `wrangler.toml` - Document API_TOKEN secret requirement
  - `README.md` - Add setup instructions for API token
- **Breaking change**: Existing clients must include valid API token in requests
