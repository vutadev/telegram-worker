# Implementation Tasks

## 1. Project Setup
- [x] 1.1 Initialize Cloudflare Workers project with TypeScript
- [x] 1.2 Install and configure Biome for code formatting and linting
- [x] 1.3 Create `wrangler.toml` configuration file with D1 binding
- [x] 1.4 Set up project structure (`src/`, `types/`, etc.)

## 2. Database Schema
- [x] 2.1 Create `schema.sql` with profiles table definition
- [x] 2.2 Create D1 database using Wrangler CLI
- [x] 2.3 Apply schema migration to D1 database
- [x] 2.4 Verify database creation and schema with Wrangler CLI

## 3. Type Definitions
- [x] 3.1 Create `src/types.ts` with request/response interfaces
- [x] 3.2 Define `SendMessageRequest` type (chatId, botToken, content, profileId)
- [x] 3.3 Define `Profile` type (id, chatIds, botToken, timestamps)
- [x] 3.4 Define `ApiResponse` and `ApiError` types for consistent responses
- [x] 3.5 Define `TelegramApiResponse` type for Telegram Bot API responses

## 4. Validation Utilities
- [x] 4.1 Create `src/utils/validation.ts` module
- [x] 4.2 Implement `validateBotToken()` function with regex pattern
- [x] 4.3 Implement `validateChatId()` function for numeric strings
- [x] 4.4 Implement `validateChatIds()` for array validation
- [x] 4.5 Implement `validateProfileId()` for alphanumeric + hyphen/underscore
- [x] 4.6 Implement `validateMessageContent()` for length and format checks

## 5. Telegram API Client
- [x] 5.1 Create `src/services/telegram.ts` module
- [x] 5.2 Implement `sendMessage()` function to call Telegram Bot API
- [x] 5.3 Add error handling for Telegram API failures
- [x] 5.4 Add support for structured content (parse_mode, etc.)
- [x] 5.5 Add parallel sending for multiple chat IDs using `Promise.all()`
- [x] 5.6 Implement token sanitization in error responses

## 6. Database Service
- [x] 6.1 Create `src/services/database.ts` module
- [x] 6.2 Implement `createProfile()` function with D1 INSERT
- [x] 6.3 Implement `getProfile()` function with D1 SELECT by ID
- [x] 6.4 Implement `listProfiles()` function with pagination (limit/offset)
- [x] 6.5 Implement `updateProfile()` function with D1 UPDATE
- [x] 6.6 Implement `deleteProfile()` function with D1 DELETE
- [x] 6.7 Add proper timestamp handling (created_at, updated_at)

## 7. Message Forwarding Handler
- [x] 7.1 Create `src/handlers/message.ts` module
- [x] 7.2 Implement request parsing and validation
- [x] 7.3 Add logic to resolve profile ID if provided
- [x] 7.4 Handle single vs multiple chat IDs
- [x] 7.5 Call Telegram service to send messages
- [x] 7.6 Format success responses with message details
- [x] 7.7 Format error responses for validation/API failures
- [x] 7.8 Implement HTTP 207 Multi-Status for partial batch failures

## 8. Profile Management Handler
- [x] 8.1 Create `src/handlers/profile.ts` module
- [x] 8.2 Implement POST `/profiles` endpoint (create)
- [x] 8.3 Implement GET `/profiles/:id` endpoint (retrieve)
- [x] 8.4 Implement GET `/profiles` endpoint (list with pagination)
- [x] 8.5 Implement PUT `/profiles/:id` endpoint (update)
- [x] 8.6 Implement DELETE `/profiles/:id` endpoint (delete)
- [x] 8.7 Ensure bot tokens are excluded from all response bodies
- [x] 8.8 Add validation for all input parameters

## 9. Main Worker Entry Point
- [x] 9.1 Create `src/index.ts` as Cloudflare Worker entry point
- [x] 9.2 Implement request router for `/send-message` and `/profiles` routes
- [x] 9.3 Add HTTP method routing (GET, POST, PUT, DELETE)
- [x] 9.4 Add CORS headers if needed for browser access
- [x] 9.5 Implement global error handling and 404 responses
- [x] 9.6 Add request logging (without sensitive data)

## 10. Testing and Validation
- [x] 10.1 Test `/send-message` with single chat ID using `wrangler dev`
- [x] 10.2 Test `/send-message` with multiple chat IDs
- [x] 10.3 Test profile creation, retrieval, update, and deletion
- [x] 10.4 Test sending via profile ID
- [x] 10.5 Verify validation errors for invalid inputs
- [x] 10.6 Test Telegram API error handling with invalid bot token
- [x] 10.7 Verify bot tokens are never exposed in responses or logs
- [x] 10.8 Test pagination for profile listing

## 11. Deployment
- [x] 11.1 Configure production D1 database in Cloudflare dashboard
- [x] 11.2 Apply schema migration to production D1
- [x] 11.3 Deploy worker to Cloudflare using `wrangler deploy`
- [x] 11.4 Verify deployment and test with real Telegram bot
- [x] 11.5 Document API endpoints and request/response formats
- [x] 11.6 Create example cURL commands or Postman collection
