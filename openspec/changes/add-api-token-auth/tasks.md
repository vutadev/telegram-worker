# Implementation Tasks

## Setup

- [x] Verify Cloudflare Workers environment supports secrets
- [x] Document API_TOKEN secret requirement in wrangler.toml comments
- [x] Add setup instructions to README.md for configuring API token

## Type Definitions

- [x] Add `API_TOKEN: string` to Env interface in `src/types.ts`
- [x] Add type for authentication result (if needed)

## Core Authentication Logic

- [x] Create `src/middleware/auth.ts` file
- [x] Implement `extractBearerToken(header: string | null): string | null` function
  - [x] Check if header exists
  - [x] Verify "Bearer " prefix
  - [x] Extract and return token portion
  - [x] Return null for invalid format
- [x] Implement `authenticateRequest(request: Request, env: Env): boolean` function
  - [x] Extract Authorization header from request
  - [x] Call extractBearerToken to parse token
  - [x] Compare token with env.API_TOKEN using constant-time comparison
  - [x] Return true for valid token, false otherwise
- [ ] Add unit tests for authentication functions

## Response Helpers

- [x] Add `unauthorizedResponse()` function to `src/utils/response.ts`
  - [x] Return 401 status code
  - [x] Include CORS headers
  - [x] Return JSON body: `{"success": false, "error": "Unauthorized"}`

## Integration

- [x] Modify `src/index.ts` fetch handler
  - [x] Import authentication middleware
  - [x] Check if request method is OPTIONS
  - [x] If OPTIONS, return CORS response immediately
  - [x] Call authenticateRequest for all other methods
  - [x] If authentication fails, return unauthorizedResponse()
  - [x] Only proceed to routeRequest if authenticated
- [x] Ensure CORS headers are included in 401 responses

## Configuration

- [x] Update `wrangler.toml` with comment documenting API_TOKEN requirement
- [x] Add example in comments: `# Set via: wrangler secret put API_TOKEN`

## Documentation

- [x] Update README.md with authentication section
  - [x] Explain API token requirement
  - [x] Document how to set token: `wrangler secret put API_TOKEN`
  - [x] Show example curl command with Bearer token
  - [x] Document Authorization header format
- [x] Add troubleshooting section for common auth errors
- [x] Update example requests to include Authorization header

## Testing

- [x] Test valid token authentication
  - [x] Send request with correct Bearer token
  - [x] Verify request is processed successfully
- [x] Test invalid token rejection
  - [x] Send request with incorrect Bearer token
  - [x] Verify 401 response returned
- [x] Test missing Authorization header
  - [x] Send request without Authorization header
  - [x] Verify 401 response returned
- [x] Test malformed Authorization header
  - [x] Send request with "Bearer" but no token
  - [x] Send request with token but no "Bearer" prefix
  - [x] Verify 401 responses returned
- [x] Test OPTIONS request bypasses auth
  - [x] Send OPTIONS request without Authorization header
  - [x] Verify CORS headers returned without 401
- [x] Test all endpoints require authentication
  - [x] POST /send-message without token → 401
  - [x] POST /profiles without token → 401
  - [x] GET /profiles without token → 401
  - [x] GET /profiles/:id without token → 401
  - [x] PUT /profiles/:id without token → 401
  - [x] DELETE /profiles/:id without token → 401
- [x] Test CORS headers in error responses
  - [x] Verify 401 responses include Access-Control-Allow-Origin header

## Deployment

- [ ] Set API_TOKEN secret in Cloudflare
  - [ ] Run `wrangler secret put API_TOKEN`
  - [ ] Enter secure token value
  - [ ] Verify secret is stored
- [ ] Deploy worker with authentication changes
- [ ] Test deployed worker with authentication
- [ ] Update any existing clients with API token

## Verification

- [x] Run `openspec validate add-api-token-auth --strict`
- [x] Confirm all requirements have test coverage
- [x] Verify no token values appear in logs or error messages
- [x] Confirm CORS still works for authenticated requests
