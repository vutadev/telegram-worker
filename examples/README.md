# Example Scripts

This directory contains example bash scripts demonstrating how to use the Telegram Worker API.

## Available Examples

### 1. send-single-message.sh

Send a message to a single Telegram chat using direct authentication.

**Features:**
- Direct bot token and chat ID authentication
- Simple text message
- Error handling with exit codes
- JSON response parsing

**Usage:**
```bash
# Edit the script to add your credentials
vim send-single-message.sh

# Run the script
./send-single-message.sh
```

---

### 2. send-batch-message.sh

Send the same message to multiple chats in a single API call.

**Features:**
- Batch sending to multiple chat IDs
- Handles HTTP 207 Multi-Status responses
- Shows per-chat success/failure status
- Summary statistics (total sent/failed)

**Usage:**
```bash
# Edit the script to add your credentials and chat IDs
vim send-batch-message.sh

# Run the script
./send-batch-message.sh
```

---

### 3. create-profile.sh

Create a reusable profile that stores bot token and chat IDs.

**Features:**
- Profile creation with validation
- Duplicate detection
- Usage instructions in output
- Error handling for common issues

**Usage:**
```bash
# Edit the script to configure your profile
vim create-profile.sh

# Run the script
./create-profile.sh
```

---

### 4. use-profile.sh

Send messages using a stored profile (simplified authentication).

**Features:**
- Profile existence check
- Sends messages without providing credentials
- Shows profile details before sending
- Handles partial batch failures

**Usage:**
```bash
# Create a profile first (or use create-profile.sh)
curl -X POST http://localhost:8787/profiles \
  -H "Content-Type: application/json" \
  -d '{
    "id": "my-production-bot",
    "chatIds": ["123456789"],
    "botToken": "YOUR_BOT_TOKEN"
  }'

# Edit the script to use your profile ID
vim use-profile.sh

# Run the script
./use-profile.sh
```

---

## Prerequisites

### Required Tools

- **bash** - Shell interpreter (usually pre-installed)
- **curl** - HTTP client (usually pre-installed)
- **jq** - JSON parser (optional, for formatted output)

Install jq on macOS:
```bash
brew install jq
```

Install jq on Ubuntu/Debian:
```bash
sudo apt-get install jq
```

Install jq on CentOS/RHEL:
```bash
sudo yum install jq
```

### Configuration

Before running the scripts, you need:

1. **Worker URL**
   - Local: `http://localhost:8787`
   - Production: `https://your-worker.workers.dev`

2. **Telegram Bot Token**
   - Get from [@BotFather](https://t.me/BotFather)
   - Format: `123456:ABC-DEF...`

3. **Chat ID(s)**
   - Personal: Get from [@userinfobot](https://t.me/userinfobot)
   - Group: Add bot to group, send message, check with:
     ```bash
     curl "https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates"
     ```

---

## Quick Start

### 1. Send Your First Message

```bash
# Edit send-single-message.sh with your credentials
vim send-single-message.sh

# Make it executable
chmod +x send-single-message.sh

# Run it
./send-single-message.sh
```

### 2. Set Up a Profile

```bash
# Edit create-profile.sh with your credentials
vim create-profile.sh

# Run it
./create-profile.sh
```

### 3. Use the Profile

```bash
# Edit use-profile.sh to match your profile ID
vim use-profile.sh

# Run it
./use-profile.sh
```

---

## Advanced Usage

### Using Environment Variables

Instead of editing scripts, you can use environment variables:

```bash
# Set environment variables
export WORKER_URL="http://localhost:8787"
export BOT_TOKEN="123456:ABC-DEF..."
export CHAT_ID="123456789"

# Modify script to use environment variables
curl -X POST "$WORKER_URL/send-message" \
  -H "Content-Type: application/json" \
  -d "{
    \"chatId\": \"$CHAT_ID\",
    \"botToken\": \"$BOT_TOKEN\",
    \"content\": \"Message from environment variables\"
  }"
```

### Sending Formatted Messages

HTML formatting:
```bash
curl -X POST http://localhost:8787/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "chatId": "123456789",
    "botToken": "YOUR_BOT_TOKEN",
    "content": {
      "text": "<b>Bold</b> and <i>italic</i> text",
      "parse_mode": "HTML"
    }
  }'
```

Markdown formatting:
```bash
curl -X POST http://localhost:8787/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "chatId": "123456789",
    "botToken": "YOUR_BOT_TOKEN",
    "content": {
      "text": "*Bold* and _italic_ text",
      "parse_mode": "Markdown"
    }
  }'
```

### Silent Notifications

Send without notification sound:
```bash
curl -X POST http://localhost:8787/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "chatId": "123456789",
    "botToken": "YOUR_BOT_TOKEN",
    "content": {
      "text": "Silent message",
      "disable_notification": true
    }
  }'
```

### Disable Link Previews

```bash
curl -X POST http://localhost:8787/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "chatId": "123456789",
    "botToken": "YOUR_BOT_TOKEN",
    "content": {
      "text": "Check out https://example.com",
      "disable_web_page_preview": true
    }
  }'
```

---

## Error Handling

### Common Errors

**"Unauthorized: bot token is invalid"**
```bash
# Check your bot token format
echo $BOT_TOKEN
# Should be: 123456:ABC-DEF...

# Generate a new token via @BotFather if needed
```

**"Chat not found"**
```bash
# Verify chat ID
echo $CHAT_ID
# Should be a numeric string like "123456789" or "-987654321"
```

**"Forbidden: bot was blocked by the user"**
```bash
# User has blocked your bot
# Ask them to unblock it or remove their chat ID
```

**"Forbidden: bot is not a member of the supergroup chat"**
```bash
# Add your bot to the group/channel first
```

### Script Exit Codes

All scripts use standard exit codes:

- `0` - Success
- `1` - Failure

Check exit code in bash:
```bash
./send-single-message.sh
echo $?  # Prints 0 for success, 1 for failure
```

Use in conditional logic:
```bash
if ./send-single-message.sh; then
  echo "Message sent successfully"
else
  echo "Failed to send message"
fi
```

---

## Integration Examples

### Cron Job

Send daily reports:
```bash
# Edit crontab
crontab -e

# Add line to send message every day at 9 AM
0 9 * * * /path/to/telegram-worker/examples/use-profile.sh
```

### Git Hooks

Notify on push:
```bash
# .git/hooks/post-commit
#!/bin/bash
WORKER_URL="http://localhost:8787"
PROFILE_ID="git-notifications"
COMMIT_MSG=$(git log -1 --pretty=%B)

curl -X POST "$WORKER_URL/send-message" \
  -H "Content-Type: application/json" \
  -d "{
    \"profileId\": \"$PROFILE_ID\",
    \"content\": \"New commit: $COMMIT_MSG\"
  }"
```

### GitHub Actions

See [DEPLOYMENT.md](../DEPLOYMENT.md) for CI/CD integration examples.

---

## Testing

### Test Scripts Without Sending

Use a test bot and test chat to avoid spamming:

```bash
# Create a test bot via @BotFather
# Start a chat with your test bot
# Get your test chat ID from @userinfobot

# Set test credentials
export TEST_BOT_TOKEN="123456:TEST-TOKEN"
export TEST_CHAT_ID="123456789"

# Modify scripts to use test credentials
```

### Mock Mode (Future Enhancement)

Request a mock mode feature that returns success without actually sending:
```bash
curl -X POST "$WORKER_URL/send-message?mock=true" \
  -H "Content-Type: application/json" \
  -d '{...}'
```

---

## Troubleshooting

### Script Shows "command not found: jq"

The scripts work without jq, but output is less readable.

Install jq:
```bash
# macOS
brew install jq

# Ubuntu/Debian
sudo apt-get install jq

# Or remove jq usage from scripts
```

### Script Shows "Permission denied"

Make scripts executable:
```bash
chmod +x *.sh
```

### Cannot Connect to Worker

**Local development:**
```bash
# Make sure worker is running
npm run dev

# Test connection
curl http://localhost:8787/profiles
```

**Production:**
```bash
# Verify worker URL
curl https://your-worker.workers.dev/profiles

# Check worker is deployed
wrangler deployments list
```

---

## Additional Resources

- [API Reference](../API_REFERENCE.md) - Complete API documentation
- [Deployment Guide](../DEPLOYMENT.md) - Production deployment instructions
- [Main README](../README.md) - Project overview and features
- [Telegram Bot API](https://core.telegram.org/bots/api) - Official Telegram documentation

---

## Contributing

Found an issue with the examples? Have a suggestion for a new example script?

1. Open an issue on GitHub
2. Submit a pull request with your improvements
3. Share your use case in the discussions

---

## License

These examples are part of the Telegram Worker project and are provided under the same license (ISC).
