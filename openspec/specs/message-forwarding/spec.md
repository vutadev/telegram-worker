# message-forwarding Specification

## Purpose
TBD - created by archiving change add-telegram-forwarding. Update Purpose after archive.
## Requirements
### Requirement: Send Message to Single Chat
The system SHALL accept HTTP POST requests to forward text messages to a single Telegram chat via the Telegram Bot API.

#### Scenario: Send text message successfully
- **WHEN** a valid POST request is sent to `/send-message` with `chatId`, `botToken`, and text `content`
- **THEN** the system forwards the message to Telegram Bot API
- **AND** returns HTTP 200 with success response containing message details

#### Scenario: Send with invalid bot token
- **WHEN** a POST request is sent with an incorrectly formatted bot token
- **THEN** the system returns HTTP 400 with error message indicating invalid token format

#### Scenario: Send to non-existent chat
- **WHEN** a POST request is sent with a valid token but non-existent chat ID
- **THEN** the system forwards to Telegram API
- **AND** returns HTTP 400 with Telegram API error details

### Requirement: Send Message to Multiple Chats
The system SHALL accept chat IDs as either a single string or an array of strings, enabling batch message sending.

#### Scenario: Send to multiple chats successfully
- **WHEN** a POST request is sent with `chatId` as an array of valid chat IDs
- **THEN** the system sends the message to each chat ID in parallel
- **AND** returns HTTP 200 with an array of results showing success/failure per chat

#### Scenario: Partial failure in batch send
- **WHEN** a POST request is sent to multiple chats and some fail
- **THEN** the system returns HTTP 207 (Multi-Status) with individual results
- **AND** includes error details for failed sends

### Requirement: Content Format Support
The system SHALL accept message content as either plain text or a structured JSON object with Telegram formatting options.

#### Scenario: Send plain text content
- **WHEN** the `content` field is a string
- **THEN** the system sends it as-is to Telegram's `text` parameter

#### Scenario: Send structured content with formatting
- **WHEN** the `content` field is a JSON object with `text` and `parse_mode` fields
- **THEN** the system passes both parameters to Telegram Bot API
- **AND** respects the specified parse mode (HTML, Markdown, etc.)

### Requirement: Input Validation
The system SHALL validate all request parameters before forwarding to Telegram Bot API.

#### Scenario: Validate bot token format
- **WHEN** a request contains a bot token
- **THEN** the system validates it matches the pattern `\d+:[A-Za-z0-9_-]{35}`
- **AND** rejects invalid formats with HTTP 400

#### Scenario: Validate chat ID format
- **WHEN** a request contains chat IDs
- **THEN** the system validates each is a numeric string (positive or negative integer)
- **AND** rejects invalid formats with HTTP 400

#### Scenario: Validate message length
- **WHEN** text content exceeds 4096 characters
- **THEN** the system returns HTTP 400 with error message about content length limit

### Requirement: Profile-Based Sending
The system SHALL support sending messages using a stored profile ID instead of explicit chat IDs and bot tokens.

#### Scenario: Send using profile ID
- **WHEN** a POST request includes `profileId` instead of `chatId` and `botToken`
- **THEN** the system retrieves the profile from D1 database
- **AND** uses the stored chat IDs and bot token for sending
- **AND** returns HTTP 200 with message results

#### Scenario: Send with non-existent profile
- **WHEN** a POST request references a profile ID that doesn't exist
- **THEN** the system returns HTTP 404 with error message

#### Scenario: Profile overrides explicit parameters
- **WHEN** a request includes both `profileId` and explicit `chatId` or `botToken`
- **THEN** the system prioritizes explicit parameters over profile values

### Requirement: Error Response Format
The system SHALL return structured error responses with actionable information.

#### Scenario: Return structured error for validation failures
- **WHEN** validation fails
- **THEN** the response includes `success: false`, `error` message, and `details` object
- **AND** HTTP status code reflects error type (400 for validation, 404 for not found)

#### Scenario: Include Telegram API errors
- **WHEN** Telegram Bot API returns an error
- **THEN** the system includes the Telegram error description in response details
- **AND** preserves the original error context for debugging

### Requirement: Security and Privacy
The system SHALL protect sensitive bot tokens from exposure in logs and responses.

#### Scenario: Never log bot tokens
- **WHEN** any error occurs during message sending
- **THEN** bot tokens are never included in error messages or logs
- **AND** tokens are redacted in any debugging output

#### Scenario: Sanitize error responses
- **WHEN** returning error responses to clients
- **THEN** bot tokens are excluded from response bodies
- **AND** only non-sensitive error details are included

