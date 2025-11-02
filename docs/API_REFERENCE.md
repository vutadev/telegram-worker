# API Reference

Complete API documentation for the Telegram Worker service.

## Base URL

```
Local Development: http://localhost:8787
Production: https://your-worker.workers.dev
```

## Authentication

The current version does not require authentication. For production use, consider implementing:
- API key authentication via headers
- JWT token validation
- Cloudflare Access integration

## Common Response Format

All API responses follow a consistent format:

**Success Response:**
```json
{
  "success": true,
  "data": { /* endpoint-specific data */ }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Human-readable error message",
  "details": "Optional additional details (only in some errors)"
}
```

## HTTP Status Codes

| Code | Meaning | Usage |
|------|---------|-------|
| 200 | OK | Request successful |
| 201 | Created | Resource created successfully |
| 207 | Multi-Status | Partial success (batch operations) |
| 400 | Bad Request | Invalid input or missing required fields |
| 404 | Not Found | Resource or route not found |
| 405 | Method Not Allowed | Invalid HTTP method for endpoint |
| 500 | Internal Server Error | Server error or external API failure |

---

## Endpoints

### 1. Send Message

Send a message to one or multiple Telegram chats.

**Endpoint:** `POST /send-message`

**Content-Type:** `application/json`

#### Request Body

**Option 1: Direct Mode (Simple)**
```json
{
  "chatId": "123456789",
  "botToken": "123456:ABC-DEF...",
  "content": "Simple text message"
}
```

**Option 2: Direct Mode (Formatted)**
```json
{
  "chatId": "123456789",
  "botToken": "123456:ABC-DEF...",
  "content": {
    "text": "<b>Formatted</b> message",
    "parse_mode": "HTML",
    "disable_web_page_preview": true,
    "disable_notification": false
  }
}
```

**Option 3: Batch Mode (Multiple Chats)**
```json
{
  "chatId": ["123456789", "-987654321", "555555555"],
  "botToken": "123456:ABC-DEF...",
  "content": "Message to multiple chats"
}
```

**Option 4: Profile Mode**
```json
{
  "profileId": "my-profile",
  "content": "Message using stored credentials"
}
```

#### Request Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `chatId` | `string` or `string[]` | Conditional* | Single chat ID or array of chat IDs |
| `botToken` | `string` | Conditional* | Telegram bot token |
| `content` | `string` or `object` | Yes | Message content (text or structured) |
| `profileId` | `string` | Conditional* | Profile ID to use stored credentials |

*Required if `profileId` is not provided.

**Content Object Fields:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `text` | `string` | Yes | Message text (1-4096 characters) |
| `parse_mode` | `"HTML"` \| `"Markdown"` \| `"MarkdownV2"` | No | Formatting mode |
| `disable_web_page_preview` | `boolean` | No | Disable link previews |
| `disable_notification` | `boolean` | No | Send silently |

#### Success Response (200 OK)

All messages sent successfully:

```json
{
  "success": true,
  "data": {
    "results": [
      {
        "chatId": "123456789",
        "success": true,
        "messageId": 42
      }
    ],
    "totalSent": 1,
    "totalFailed": 0
  }
}
```

#### Partial Success Response (207 Multi-Status)

Some messages sent, some failed:

```json
{
  "success": true,
  "data": {
    "results": [
      {
        "chatId": "123456789",
        "success": true,
        "messageId": 42
      },
      {
        "chatId": "-987654321",
        "success": false,
        "error": "Forbidden: bot is not a member of the supergroup chat"
      },
      {
        "chatId": "555555555",
        "success": true,
        "messageId": 43
      }
    ],
    "totalSent": 2,
    "totalFailed": 1
  }
}
```

#### Error Responses

**400 Bad Request** - Missing required field:
```json
{
  "success": false,
  "error": "Missing required field: content"
}
```

**400 Bad Request** - Invalid chat ID:
```json
{
  "success": false,
  "error": "Invalid chat ID: must be a numeric string"
}
```

**400 Bad Request** - Invalid bot token:
```json
{
  "success": false,
  "error": "Invalid bot token format. Expected format: 123456:ABC-DEF..."
}
```

**400 Bad Request** - Profile and chatId both provided:
```json
{
  "success": false,
  "error": "Cannot specify both profileId and chatId. Use profileId alone or provide chatId with botToken."
}
```

**404 Not Found** - Profile not found:
```json
{
  "success": false,
  "error": "Profile not found: my-profile"
}
```

**500 Internal Server Error** - All messages failed:
```json
{
  "success": true,
  "data": {
    "results": [
      {
        "chatId": "123456789",
        "success": false,
        "error": "Unauthorized: bot token is invalid"
      }
    ],
    "totalSent": 0,
    "totalFailed": 1
  }
}
```

#### cURL Examples

**Send simple text message:**
```bash
curl -X POST http://localhost:8787/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "chatId": "123456789",
    "botToken": "123456:ABC-DEF...",
    "content": "Hello, World!"
  }'
```

**Send formatted HTML message:**
```bash
curl -X POST http://localhost:8787/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "chatId": "123456789",
    "botToken": "123456:ABC-DEF...",
    "content": {
      "text": "<b>Alert!</b>\nSomething important happened.",
      "parse_mode": "HTML",
      "disable_notification": false
    }
  }'
```

**Send to multiple chats:**
```bash
curl -X POST http://localhost:8787/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "chatId": ["123456789", "-987654321"],
    "botToken": "123456:ABC-DEF...",
    "content": "Broadcast to all!"
  }'
```

**Send using profile:**
```bash
curl -X POST http://localhost:8787/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "profileId": "my-profile",
    "content": "Using stored profile"
  }'
```

---

### 2. Create Profile

Create a new profile with bot token and chat IDs.

**Endpoint:** `POST /profiles`

**Content-Type:** `application/json`

#### Request Body

```json
{
  "id": "production-bot",
  "chatIds": ["123456789", "-987654321"],
  "botToken": "123456:ABC-DEF..."
}
```

#### Request Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | Yes | Profile identifier (alphanumeric, hyphens, underscores) |
| `chatIds` | `string[]` | Yes | Array of chat IDs (at least one required) |
| `botToken` | `string` | Yes | Telegram bot token |

#### Success Response (201 Created)

```json
{
  "success": true,
  "data": {
    "id": "production-bot",
    "chat_ids": "[\"123456789\",\"-987654321\"]",
    "created_at": 1699999999999,
    "updated_at": 1699999999999
  }
}
```

**Note:** The `bot_token` is never included in responses for security.

#### Error Responses

**400 Bad Request** - Missing required field:
```json
{
  "success": false,
  "error": "Missing required field: id"
}
```

**400 Bad Request** - Invalid profile ID:
```json
{
  "success": false,
  "error": "Invalid profile ID. Must be alphanumeric with hyphens or underscores, 1-64 characters."
}
```

**400 Bad Request** - Profile already exists:
```json
{
  "success": false,
  "error": "Profile already exists: production-bot"
}
```

**400 Bad Request** - Empty chat IDs:
```json
{
  "success": false,
  "error": "At least one chat ID is required"
}
```

#### cURL Example

```bash
curl -X POST http://localhost:8787/profiles \
  -H "Content-Type: application/json" \
  -d '{
    "id": "my-bot",
    "chatIds": ["123456789", "-987654321"],
    "botToken": "123456:ABC-DEF..."
  }'
```

---

### 3. Get Profile

Retrieve a specific profile by ID.

**Endpoint:** `GET /profiles/:id`

**Parameters:**
- `:id` - Profile identifier (path parameter)

#### Success Response (200 OK)

```json
{
  "success": true,
  "data": {
    "id": "production-bot",
    "chat_ids": "[\"123456789\",\"-987654321\"]",
    "created_at": 1699999999999,
    "updated_at": 1699999999999
  }
}
```

**Note:** The `bot_token` is never included in responses.

#### Error Responses

**400 Bad Request** - Invalid profile ID format:
```json
{
  "success": false,
  "error": "Invalid profile ID. Must be alphanumeric with hyphens or underscores, 1-64 characters."
}
```

**404 Not Found** - Profile doesn't exist:
```json
{
  "success": false,
  "error": "Profile not found: production-bot"
}
```

#### cURL Example

```bash
curl http://localhost:8787/profiles/my-bot
```

---

### 4. List Profiles

List all profiles with pagination.

**Endpoint:** `GET /profiles`

**Query Parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `limit` | `number` | No | 50 | Maximum profiles to return (1-1000) |
| `offset` | `number` | No | 0 | Number of profiles to skip |

#### Success Response (200 OK)

```json
{
  "success": true,
  "data": [
    {
      "id": "profile-1",
      "chat_ids": "[\"123456789\"]",
      "created_at": 1699999999999,
      "updated_at": 1699999999999
    },
    {
      "id": "profile-2",
      "chat_ids": "[\"111\",\"222\"]",
      "created_at": 1699999999998,
      "updated_at": 1699999999998
    }
  ]
}
```

**Note:** Bot tokens are never included in responses.

#### Error Responses

**400 Bad Request** - Invalid limit:
```json
{
  "success": false,
  "error": "Invalid limit parameter. Must be a positive integer."
}
```

**400 Bad Request** - Invalid offset:
```json
{
  "success": false,
  "error": "Invalid offset parameter. Must be a non-negative integer."
}
```

#### cURL Examples

**List first 10 profiles:**
```bash
curl "http://localhost:8787/profiles?limit=10&offset=0"
```

**List all profiles (default pagination):**
```bash
curl http://localhost:8787/profiles
```

**Paginate through profiles:**
```bash
# First page
curl "http://localhost:8787/profiles?limit=10&offset=0"

# Second page
curl "http://localhost:8787/profiles?limit=10&offset=10"

# Third page
curl "http://localhost:8787/profiles?limit=10&offset=20"
```

---

### 5. Update Profile

Update an existing profile's chat IDs and/or bot token.

**Endpoint:** `PUT /profiles/:id`

**Parameters:**
- `:id` - Profile identifier (path parameter)

**Content-Type:** `application/json`

#### Request Body

At least one field is required:

```json
{
  "chatIds": ["111111111", "222222222"],
  "botToken": "123456:NEW-TOKEN"
}
```

Or update just one field:

```json
{
  "chatIds": ["999999999"]
}
```

#### Request Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `chatIds` | `string[]` | No* | New array of chat IDs |
| `botToken` | `string` | No* | New bot token |

*At least one field must be provided.

#### Success Response (200 OK)

```json
{
  "success": true,
  "data": {
    "id": "production-bot",
    "chat_ids": "[\"111111111\",\"222222222\"]",
    "created_at": 1699999999999,
    "updated_at": 1700000000000
  }
}
```

**Note:** The `updated_at` timestamp is automatically updated.

#### Error Responses

**400 Bad Request** - No fields provided:
```json
{
  "success": false,
  "error": "At least one field must be provided: chatIds or botToken"
}
```

**400 Bad Request** - Invalid chat IDs:
```json
{
  "success": false,
  "error": "Invalid chat ID: must be a numeric string"
}
```

**404 Not Found** - Profile doesn't exist:
```json
{
  "success": false,
  "error": "Profile not found: production-bot"
}
```

#### cURL Examples

**Update chat IDs only:**
```bash
curl -X PUT http://localhost:8787/profiles/my-bot \
  -H "Content-Type: application/json" \
  -d '{
    "chatIds": ["111111111", "222222222"]
  }'
```

**Update bot token only:**
```bash
curl -X PUT http://localhost:8787/profiles/my-bot \
  -H "Content-Type: application/json" \
  -d '{
    "botToken": "123456:NEW-TOKEN"
  }'
```

**Update both:**
```bash
curl -X PUT http://localhost:8787/profiles/my-bot \
  -H "Content-Type: application/json" \
  -d '{
    "chatIds": ["333333333"],
    "botToken": "123456:NEW-TOKEN"
  }'
```

---

### 6. Delete Profile

Delete a profile permanently.

**Endpoint:** `DELETE /profiles/:id`

**Parameters:**
- `:id` - Profile identifier (path parameter)

#### Success Response (200 OK)

```json
{
  "success": true,
  "data": {
    "message": "Profile deleted successfully"
  }
}
```

#### Error Responses

**400 Bad Request** - Invalid profile ID format:
```json
{
  "success": false,
  "error": "Invalid profile ID. Must be alphanumeric with hyphens or underscores, 1-64 characters."
}
```

**404 Not Found** - Profile doesn't exist:
```json
{
  "success": false,
  "error": "Profile not found: production-bot"
}
```

#### cURL Example

```bash
curl -X DELETE http://localhost:8787/profiles/my-bot
```

---

## Error Codes

### Telegram API Errors

When forwarding messages, the Telegram Bot API may return errors. These are included in the `error` field of failed send results:

| Error | Cause | Solution |
|-------|-------|----------|
| "Unauthorized: bot token is invalid" | Invalid or revoked bot token | Generate new token via @BotFather |
| "Bad Request: chat not found" | Invalid chat ID | Verify chat ID is correct |
| "Forbidden: bot was blocked by the user" | User blocked the bot | Ask user to unblock or remove chat ID |
| "Forbidden: bot is not a member of the supergroup chat" | Bot not in group/channel | Add bot to group/channel |
| "Bad Request: message text is empty" | Empty message content | Provide non-empty text |
| "Bad Request: message is too long" | Message exceeds 4096 characters | Split into multiple messages |

### Validation Errors

| Error | Cause | Solution |
|-------|-------|----------|
| "Missing required field: {field}" | Required field not provided | Include the missing field |
| "Invalid chat ID: must be a numeric string" | Chat ID is not numeric | Use numeric string (e.g., "123456789") |
| "Invalid bot token format" | Bot token doesn't match pattern | Use format: `123456:ABC-DEF...` |
| "At least one chat ID is required" | Empty chatIds array | Provide at least one chat ID |
| "Invalid profile ID" | Profile ID has invalid characters | Use alphanumeric, hyphens, underscores |
| "Profile already exists" | Duplicate profile ID | Use a different ID or update existing |

---

## Advanced Examples

### Error Handling in Scripts

**Bash script with error handling:**

```bash
#!/bin/bash

WORKER_URL="http://localhost:8787"
BOT_TOKEN="123456:ABC-DEF..."
CHAT_ID="123456789"

response=$(curl -s -w "\n%{http_code}" -X POST "$WORKER_URL/send-message" \
  -H "Content-Type: application/json" \
  -d "{
    \"chatId\": \"$CHAT_ID\",
    \"botToken\": \"$BOT_TOKEN\",
    \"content\": \"Test message\"
  }")

http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | sed '$d')

if [ "$http_code" -eq 200 ]; then
  echo "Success: $body"
elif [ "$http_code" -eq 207 ]; then
  echo "Partial success: $body"
else
  echo "Error ($http_code): $body"
  exit 1
fi
```

### Batch Processing with Retry Logic

**Python script for robust batch sending:**

```python
import requests
import time

WORKER_URL = "http://localhost:8787"

def send_with_retry(profile_id, content, max_retries=3):
    """Send message with exponential backoff retry."""
    for attempt in range(max_retries):
        try:
            response = requests.post(
                f"{WORKER_URL}/send-message",
                json={"profileId": profile_id, "content": content},
                timeout=10
            )

            if response.status_code in [200, 207]:
                return response.json()
            elif response.status_code == 429:  # Rate limit
                wait_time = 2 ** attempt
                print(f"Rate limited. Waiting {wait_time}s...")
                time.sleep(wait_time)
            else:
                print(f"Error {response.status_code}: {response.text}")
                return None

        except requests.exceptions.RequestException as e:
            print(f"Request failed: {e}")
            if attempt < max_retries - 1:
                time.sleep(2 ** attempt)

    return None

# Usage
result = send_with_retry("my-profile", "Important alert!")
if result and result["success"]:
    print(f"Sent: {result['data']['totalSent']} messages")
```

### Profile Management Workflow

**Complete profile lifecycle:**

```bash
# 1. Create profile
curl -X POST http://localhost:8787/profiles \
  -H "Content-Type: application/json" \
  -d '{
    "id": "alerts-bot",
    "chatIds": ["123456789"],
    "botToken": "123456:ABC-DEF..."
  }'

# 2. Use profile to send messages
curl -X POST http://localhost:8787/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "profileId": "alerts-bot",
    "content": "System alert!"
  }'

# 3. Add more chat IDs
curl -X PUT http://localhost:8787/profiles/alerts-bot \
  -H "Content-Type: application/json" \
  -d '{
    "chatIds": ["123456789", "-987654321", "555555555"]
  }'

# 4. Verify update
curl http://localhost:8787/profiles/alerts-bot

# 5. List all profiles
curl "http://localhost:8787/profiles?limit=100"

# 6. Delete when done
curl -X DELETE http://localhost:8787/profiles/alerts-bot
```

---

## Rate Limiting

The Telegram Bot API has rate limits:
- **30 messages per second** to different chats
- **20 messages per minute** to the same group
- **1 message per second** to the same private chat

The worker does not implement rate limiting. Consider:
1. Using Cloudflare Rate Limiting rules
2. Implementing client-side delays
3. Using batch operations carefully

---

## Webhooks Integration

While this worker provides a REST API, you can integrate it with webhooks:

**GitHub Actions example:**

```yaml
name: Notify on Deploy

on:
  push:
    branches: [main]

jobs:
  notify:
    runs-on: ubuntu-latest
    steps:
      - name: Send Telegram notification
        run: |
          curl -X POST ${{ secrets.WORKER_URL }}/send-message \
            -H "Content-Type: application/json" \
            -d '{
              "profileId": "github-alerts",
              "content": "✅ Deployed to production: ${{ github.sha }}"
            }'
```

---

## Best Practices

1. **Use profiles for production** - Store credentials securely in D1
2. **Handle partial failures** - Check HTTP 207 responses and retry failed chats
3. **Validate inputs client-side** - Reduce API errors and latency
4. **Use structured content** - Leverage HTML/Markdown for rich formatting
5. **Monitor rate limits** - Implement exponential backoff for retries
6. **Log message IDs** - Store `messageId` for message tracking
7. **Rotate tokens regularly** - Update profiles with new tokens periodically

---

## Support

For additional help:
- Check the main [README.md](./README.md)
- Review [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment issues
- Consult [Telegram Bot API documentation](https://core.telegram.org/bots/api)
