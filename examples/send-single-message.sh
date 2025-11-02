#!/bin/bash
#
# Send Single Message Example
#
# This script demonstrates how to send a message to a single Telegram chat
# using the /send-message endpoint with direct bot token authentication.
#
# Usage:
#   1. Edit the configuration variables below
#   2. Make the script executable: chmod +x send-single-message.sh
#   3. Run the script: ./send-single-message.sh
#

# ============================================================================
# Configuration
# ============================================================================

# Worker URL (change to your production URL)
WORKER_URL="http://localhost:8787"

# Your Telegram bot token (get from @BotFather)
BOT_TOKEN="123456:ABC-DEF1234567890abcdefGHIJKLMNOPQRSTUVWXYZ"

# Chat ID to send message to (get from @userinfobot)
CHAT_ID="123456789"

# Message content
MESSAGE="Hello from Telegram Worker! This is a test message."

# ============================================================================
# Send Message
# ============================================================================

echo "Sending message to chat ID: $CHAT_ID"
echo "Message: $MESSAGE"
echo ""

response=$(curl -s -w "\n%{http_code}" -X POST "$WORKER_URL/send-message" \
  -H "Content-Type: application/json" \
  -d "{
    \"chatId\": \"$CHAT_ID\",
    \"botToken\": \"$BOT_TOKEN\",
    \"content\": \"$MESSAGE\"
  }")

# Extract HTTP status code and response body
http_code=$(echo "$response" | tail -n1)
body=$(echo "$response" | sed '$d')

# ============================================================================
# Handle Response
# ============================================================================

echo "HTTP Status: $http_code"
echo "Response:"
echo "$body" | jq '.' 2>/dev/null || echo "$body"

if [ "$http_code" -eq 200 ]; then
  echo ""
  echo "✓ Message sent successfully!"
  exit 0
else
  echo ""
  echo "✗ Failed to send message"
  exit 1
fi
