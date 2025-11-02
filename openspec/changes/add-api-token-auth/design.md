# Design: API Token Authentication

## Overview

This change introduces API token authentication to secure all worker endpoints. Authentication is implemented as middleware that validates Bearer tokens before routing requests to handlers.

## Technical Decisions

### Token Storage

**Decision**: Use Cloudflare Secrets to store the API token

**Rationale**:
- **Security**: Secrets are encrypted at rest and not visible in wrangler.toml or version control
- **Simplicity**: Single token suitable for most use cases; supports multiple workers with different tokens
- **Standard practice**: Aligns with Cloudflare Workers best practices for sensitive data
- **Easy rotation**: Can update token without redeploying worker code

**Setup**:
```bash
wrangler secret put API_TOKEN
# Enter token value when prompted
```

**Access in code**:
```typescript
const apiToken = env.API_TOKEN; // Available in Env interface
```

### Authentication Flow

**Request lifecycle**:

```
1. Request arrives → fetch(request, env, ctx)
2. OPTIONS request? → Skip auth, return CORS headers
3. Extract Authorization header
4. Validate format: "Bearer <token>"
5. Compare token with env.API_TOKEN
6. Valid? → Route to handler
7. Invalid/missing? → Return 401 Unauthorized
```

**Middleware placement**: Before `routeRequest()` in `src/index.ts`

**Rationale**:
- Centralized authentication ensures all endpoints are protected
- Early validation prevents unnecessary processing of unauthorized requests
- Clean separation between auth and business logic

### CORS Compatibility

**Decision**: Allow OPTIONS requests without authentication

**Rationale**:
- CORS preflight requests don't include Authorization headers
- Blocking OPTIONS breaks CORS for web clients
- OPTIONS requests don't expose sensitive data or perform actions
- Actual requests (GET, POST, PUT, DELETE) still require authentication

**Implementation**:
```typescript
if (request.method === 'OPTIONS') {
  return new Response(null, { headers: corsHeaders });
}
// Auth check happens here for all other methods
```

### Token Format

**Decision**: Require "Bearer <token>" format in Authorization header

**Rationale**:
- Industry standard (RFC 6750)
- Clear token type indication
- Compatible with API clients, curl, and HTTP libraries
- Easy to validate and parse

**Validation**:
- Header must be present
- Must start with "Bearer "
- Token portion must match env.API_TOKEN exactly
- Case-sensitive comparison

### Error Handling

**Decision**: Return generic 401 responses for all authentication failures

**Rationale**:
- **Security**: Don't leak implementation details to potential attackers
- **Simplicity**: Single error response for all auth failures
- **Standard**: 401 Unauthorized is the correct HTTP status for authentication failures

**Response format**:
```json
{
  "success": false,
  "error": "Unauthorized"
}
```

**No distinction between**:
- Missing Authorization header
- Malformed Bearer token format
- Invalid token value
- Expired token (future enhancement)

This prevents timing attacks and information disclosure about token validation logic.

### Rate Limiting

**Decision**: Not included in this change

**Rationale**:
- Authentication and rate limiting are separate concerns
- Rate limiting can be added later as a separate change
- Cloudflare provides built-in rate limiting that may be sufficient
- Keeps this change focused and easier to review

## Implementation Notes

### Files to Create

- `src/middleware/auth.ts`: Authentication middleware
  - `authenticateRequest(request: Request, env: Env): boolean`
  - `extractBearerToken(header: string | null): string | null`

### Files to Modify

- `src/index.ts`: Add auth check in fetch handler
- `src/types.ts`: Add `API_TOKEN: string` to Env interface
- `src/utils/response.ts`: Add `unauthorizedResponse()` helper
- `wrangler.toml`: Add comment documenting API_TOKEN secret requirement

### Future Enhancements

Potential future changes (not in this proposal):
- Support for multiple API tokens with different permissions
- Token expiration and rotation
- Per-token rate limiting
- API token management endpoints (create, revoke, list)
- Integration with Cloudflare Access for OAuth/SSO

## Security Considerations

- Token transmitted in header, not URL (prevents logging in proxy servers)
- Constant-time comparison to prevent timing attacks
- No token value in error messages or logs
- Secrets managed through Cloudflare's secure infrastructure
- HTTPS enforced by Cloudflare Workers (no plaintext transmission)

## Testing Strategy

- Unit tests for token extraction and validation logic
- Integration tests for each endpoint with valid/invalid tokens
- Test OPTIONS requests work without authentication
- Test malformed Authorization headers
- Verify 401 responses don't leak information
