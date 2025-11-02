# API Authentication

## ADDED Requirements

### Requirement: API Token Validation

The system SHALL validate API tokens for all incoming requests except OPTIONS requests used for CORS preflight.

#### Scenario: Valid Bearer token provided

- **WHEN** request includes valid Bearer token in Authorization header
- **THEN** request is processed and routed to the appropriate handler

#### Scenario: Invalid Bearer token provided

- **WHEN** request includes Bearer token that does not match configured API_TOKEN
- **THEN** system returns HTTP 401 Unauthorized response

#### Scenario: Missing Authorization header

- **WHEN** request does not include Authorization header
- **THEN** system returns HTTP 401 Unauthorized response

#### Scenario: Malformed Authorization header

- **WHEN** request includes Authorization header without "Bearer " prefix
- **THEN** system returns HTTP 401 Unauthorized response

#### Scenario: OPTIONS request bypasses authentication

- **WHEN** OPTIONS request is sent for CORS preflight
- **THEN** system returns CORS headers without requiring authentication

### Requirement: Authorization Header Format

The system SHALL accept API tokens in the Authorization header using the Bearer token format as defined in RFC 6750.

#### Scenario: Correctly formatted Bearer token

- **WHEN** Authorization header is "Bearer <valid-token>"
- **THEN** token is extracted and validated

#### Scenario: Case-sensitive token validation

- **WHEN** Authorization header contains token with different casing than API_TOKEN
- **THEN** system returns HTTP 401 Unauthorized response

#### Scenario: Whitespace handling

- **WHEN** Authorization header contains extra whitespace around token
- **THEN** token extraction handles standard format "Bearer <token>" correctly

### Requirement: Unauthorized Response Format

The system SHALL return a consistent 401 Unauthorized response for all authentication failures without revealing specific failure reasons.

#### Scenario: Generic error message for security

- **WHEN** authentication fails for any reason
- **THEN** response body contains `{"success": false, "error": "Unauthorized"}`
- **AND** HTTP status code is 401

#### Scenario: No information leakage

- **WHEN** authentication fails due to missing header
- **THEN** error message is identical to invalid token error message

#### Scenario: CORS headers in error response

- **WHEN** authentication fails for request from web browser
- **THEN** response includes CORS headers to allow browser to read error

### Requirement: Secure Token Storage

The system SHALL retrieve API token from Cloudflare Secrets environment variable to prevent token exposure in code or configuration files.

#### Scenario: Token retrieved from environment

- **WHEN** worker initializes
- **THEN** API_TOKEN is available from env.API_TOKEN binding

#### Scenario: Token not in version control

- **WHEN** code is deployed
- **THEN** API_TOKEN value is not present in wrangler.toml or source code

### Requirement: Protected Endpoints

The system SHALL require authentication for all endpoints that perform actions or return sensitive data.

#### Scenario: Message sending requires authentication

- **WHEN** POST /send-message request is made without valid token
- **THEN** system returns 401 before attempting to send Telegram message

#### Scenario: Profile management requires authentication

- **WHEN** GET /profiles, POST /profiles, PUT /profiles/:id, or DELETE /profiles/:id request is made without valid token
- **THEN** system returns 401 before accessing database

#### Scenario: All endpoints protected by default

- **WHEN** new endpoint is added to the worker
- **THEN** authentication middleware automatically protects it without additional code
