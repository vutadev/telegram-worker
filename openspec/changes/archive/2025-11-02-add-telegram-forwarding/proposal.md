# Add Telegram Forwarding

## Why
This project needs a REST API service that forwards HTTP requests to Telegram's Bot API, enabling external systems to send Telegram messages without directly managing bot tokens and chat IDs. The service will provide a simplified interface for sending messages to single or multiple recipients and support storing reusable profiles to reduce repeated credential passing.

## What Changes
- Add REST API endpoint `/send-message` to forward messages to Telegram Bot API
- Support sending to single or multiple chat IDs in a single request
- Accept both text and JSON content formats
- Add profile management endpoints to store and retrieve chat/token combinations in Cloudflare D1
- Implement proper input validation for bot tokens, chat IDs, and message content
- Add error handling for Telegram API failures and D1 database operations

## Impact
- **Affected specs**:
  - `message-forwarding` (new capability)
  - `profile-management` (new capability)
- **Affected code**:
  - `src/index.ts` (new worker entry point)
  - `src/handlers/message.ts` (new message forwarding logic)
  - `src/handlers/profile.ts` (new profile management logic)
  - `src/types.ts` (new type definitions)
  - `wrangler.toml` (new configuration)
  - `schema.sql` (new D1 database schema)
