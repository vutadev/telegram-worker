# Project Context

## Purpose
REST API service that forwards HTTP requests to Telegram's send message API. The service acts as a proxy layer that:
- Accepts incoming requests with chat IDs, bot tokens, and message content
- Forwards messages to Telegram Bot API
- Supports both single and multiple chat IDs per request
- Stores reusable profiles (chat ID + bot token pairs) in Cloudflare D1 for convenience
- Accepts content in both text and JSON formats

## Tech Stack
- **Runtime**: Cloudflare Workers (edge compute)
- **Language**: TypeScript
- **Database**: Cloudflare D1 (SQLite-based edge database)
- **Code Quality**: Biome (formatting and linting)
- **Package Manager**: npm/pnpm (Cloudflare Workers standard)

## Project Conventions

### Code Style
- **Formatter/Linter**: Biome for all TypeScript files
- **Naming Conventions**:
  - camelCase for variables and functions
  - PascalCase for types and interfaces
  - UPPER_CASE for constants
  - Descriptive names for API endpoints (e.g., `/send-message`, `/profiles`)

### Architecture Patterns
- **Edge-First Architecture**: Designed to run on Cloudflare's edge network
- **Stateless Request Handling**: Each request is independent, no in-memory state
- **REST API Design**: Standard HTTP methods (GET, POST, PUT, DELETE) for resource operations
- **Profile Pattern**: Store frequently-used chat/token combinations as profiles to simplify repeated sends
- **Environment-Based Configuration**: Bot tokens and sensitive data via environment variables

### Testing Strategy
- **Approach**: Minimal/manual testing during development
- **Local Testing**: Use Wrangler CLI (`wrangler dev`) for local development
- **Production Testing**: Manual verification of endpoints after deployment
- **Future Consideration**: May add Miniflare-based integration tests as project grows

### Git Workflow
- **Branching**: Feature branches for new functionality, main branch for production
- **Commits**: Clear, descriptive commit messages
- **OpenSpec**: Use OpenSpec proposals for significant changes or new features
- **Deployment**: Deploy to Cloudflare Workers via `wrangler deploy`

## Domain Context

### Telegram Bot API
- This service wraps Telegram's Bot API `sendMessage` endpoint
- Bot tokens are sensitive credentials (format: `123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11`)
- Chat IDs can be positive (users/groups) or negative (supergroups/channels)
- Message content can include Telegram markdown/HTML formatting

### Cloudflare Workers Runtime
- JavaScript/TypeScript executed at the edge (globally distributed)
- V8 isolate model (not Node.js - some APIs unavailable)
- 50ms CPU time limit per request on free tier
- No file system access - use KV or D1 for persistence

## Important Constraints

### Cloudflare Workers Limitations
- **CPU Time**: 50ms (free) / 30s (paid) execution limit per request
- **Memory**: Limited memory per isolate
- **No Node.js APIs**: Cannot use fs, child_process, etc.
- **Cold Starts**: First request may be slower (V8 isolate initialization)

### Telegram API Constraints
- **Rate Limits**: Telegram enforces rate limits (30 messages/second to same chat)
- **Message Size**: Max 4096 characters for text messages
- **Bot Permissions**: Bots must be added to groups/channels before sending

### Security Considerations
- **Bot Token Protection**: Never expose tokens in logs or responses
- **Input Validation**: Validate chat IDs and content before forwarding
- **Profile Access Control**: Consider adding authentication for profile management

## External Dependencies

### Telegram Bot API
- **Endpoint**: `https://api.telegram.org/bot<token>/sendMessage`
- **Documentation**: https://core.telegram.org/bots/api
- **Authentication**: Bot token in URL path
- **Required Parameters**: `chat_id`, `text`

### Cloudflare D1
- **Type**: SQLite-based edge database
- **Purpose**: Store profiles (chat_id, bot_token pairs) for reuse
- **Access**: Via Cloudflare Workers bindings
- **Location**: Distributed to edge locations automatically

### Cloudflare Workers Runtime
- **Deployment**: Via Wrangler CLI
- **Environment Variables**: For configuration and secrets
- **Bindings**: For D1 database access
