# Design: Telegram Forwarding Service

## Context
This service runs as a Cloudflare Worker and acts as a REST API proxy between external systems and Telegram's Bot API. The primary use case is simplifying message sending by providing a single endpoint that handles multiple recipients and optional profile storage.

**Constraints:**
- Cloudflare Workers CPU time limits (50ms free, 30s paid)
- No Node.js APIs available (V8 isolate runtime)
- Telegram Bot API rate limits (30 messages/second per chat)
- D1 database is SQLite-based and distributed to edge locations

**Stakeholders:**
- External systems sending notifications/alerts via Telegram
- Bot token administrators managing credentials
- End users receiving Telegram messages

## Goals / Non-Goals

**Goals:**
- Provide simple REST API for sending Telegram messages
- Support batch sending to multiple chat IDs
- Store reusable profiles (chat + token pairs) in D1
- Handle Telegram API errors gracefully
- Validate all inputs before forwarding to Telegram
- Keep response times under Cloudflare's limits

**Non-Goals:**
- Receiving messages from Telegram (webhook handling)
- Advanced Telegram features (inline keyboards, file uploads, etc.)
- Message queuing or retry logic beyond basic error handling
- Rate limiting enforcement (rely on Telegram's limits)
- User authentication (public API with token-based access)

## Decisions

### Decision 1: REST API Structure
**What:** Use simple REST endpoints: `POST /send-message` and `/profiles` routes
**Why:**
- Aligns with standard HTTP patterns
- Easy to integrate from any HTTP client
- Clear separation of concerns (sending vs profile management)

**Alternatives considered:**
- GraphQL API: Overkill for this simple use case, adds complexity
- Webhook-based: Doesn't match the "forward on demand" requirement

### Decision 2: Request Format
**What:** Accept JSON payloads with flexible chat ID specification:
```json
{
  "chatId": "123456789" | ["123", "456"],
  "botToken": "123456:ABC-DEF...",
  "content": "text" | {"text": "...", "parse_mode": "HTML"},
  "profileId": "optional-profile-name"
}
```

**Why:**
- Supports both single and multiple recipients naturally
- Allows plain text or structured content
- Profile ID enables credential reuse without exposing tokens repeatedly

**Alternatives considered:**
- Separate endpoints for single/batch: More complex API surface
- Query parameters: Doesn't scale for multiple chat IDs or complex content

### Decision 3: Profile Storage in D1
**What:** Store profiles in D1 with schema:
```sql
CREATE TABLE profiles (
  id TEXT PRIMARY KEY,
  chat_ids TEXT NOT NULL,  -- JSON array
  bot_token TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

**Why:**
- D1 provides persistent storage across edge locations
- Simple schema matches access patterns (key-value lookups)
- JSON array for chat_ids allows flexible multi-recipient profiles

**Alternatives considered:**
- Cloudflare KV: Good for read-heavy, but D1 better for structured queries
- Separate table for chat IDs: Over-normalized for this simple use case

### Decision 4: Error Handling Strategy
**What:** Return structured errors with Telegram API details:
```json
{
  "success": false,
  "error": "Telegram API error: ...",
  "details": {...}
}
```

**Why:**
- Helps callers diagnose issues (invalid tokens, blocked bots, etc.)
- Maintains transparency about Telegram API failures
- Enables retry logic in calling systems

### Decision 5: Validation Before Forwarding
**What:** Validate inputs before calling Telegram API:
- Bot token format: `\d+:[A-Za-z0-9_-]{35}`
- Chat ID: numeric string (positive/negative)
- Content: max 4096 characters for text
- Profile ID: alphanumeric + hyphens/underscores

**Why:**
- Prevent unnecessary calls to Telegram API
- Fail fast with clear error messages
- Protect against malformed requests

## Risks / Trade-offs

### Risk: Telegram Rate Limits
**Impact:** Sending to many chat IDs could hit rate limits (30/second per chat)
**Mitigation:**
- Document rate limits clearly
- Return partial success responses indicating which sends failed
- Consider adding delay between batch sends in future iteration

### Risk: CPU Time Limits on Cloudflare Workers
**Impact:** Batch sends with many recipients could exceed 50ms on free tier
**Mitigation:**
- Send messages in parallel using `Promise.all()`
- Limit batch size to reasonable maximum (e.g., 10 recipients)
- Document CPU time constraints for users

### Risk: Bot Token Security
**Impact:** Tokens passed in requests could be logged or leaked
**Mitigation:**
- Never log bot tokens in error messages or responses
- Recommend using profiles for repeated sends (tokens stored once)
- Document security best practices for callers

### Trade-off: Profile Management Complexity
**Decision:** Keep profiles simple (no versioning, no soft deletes)
**Rationale:** Adds implementation overhead without clear user benefit
**Future:** Can add if usage patterns demand it

## Migration Plan

**Phase 1: Initial Implementation**
1. Create D1 database and run schema migration
2. Implement `/send-message` endpoint
3. Implement profile CRUD endpoints
4. Deploy to Cloudflare Workers
5. Manual testing with real Telegram bot

**Phase 2: Validation**
1. Test with multiple bot tokens
2. Verify batch sending behavior
3. Confirm D1 profile storage/retrieval
4. Load testing to check CPU limits

**Rollback Plan:**
- Delete Cloudflare Worker deployment
- Drop D1 database if needed
- No data migration required (fresh deployment)

## Open Questions

1. **Should we support message templates?** (e.g., parameterized messages)
   - Decision: Not in initial version, can add later if needed

2. **Should profiles support multiple bot tokens?**
   - Decision: No, keep 1:1 relationship for simplicity

3. **Should we validate that bot has access to chat before sending?**
   - Decision: No, let Telegram API return errors (simpler implementation)

4. **Should we support pagination for profile listings?**
   - Decision: Yes, add limit/offset parameters to profile list endpoint
