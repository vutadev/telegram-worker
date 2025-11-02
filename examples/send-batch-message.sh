#!/bin/bash
#
# Send Batch Message Example
#
# This script demonstrates how to send the same message to multiple Telegram chats
# in a single API request. The API will return a detailed status for each chat.
#
# Usage:
#   1. Edit the configuration variables below
#   2. Make the script executable: chmod +x send-batch-message.sh
#   3. Run the script: ./send-batch-message.sh
#

# ============================================================================
# Configuration
# ============================================================================

# Worker URL (change to your production URL)
WORKER_URL="http://localhost:8787"

# Your Telegram bot token (get from @BotFather)
BOT_TOKEN="123456:ABC-DEF1234567890abcdefGHIJKLMNOPQRSTUVWXYZ"

# Array of chat IDs to send message to
# Format: ["chat1", "chat2", "chat3"]
# Positive numbers = private chats, Negative numbers = groups/channels
CHAT_IDS='["123456789", "-987654321", "555555555"]'

# Message content
MESSAGE="🚀 Broadcast message to multiple chats!"

# ============================================================================
# Send Batch Message
# ============================================================================

echo "Sending batch message to multiple chats..."
echo "Chat IDs: $CHAT_IDS"
echo "Message: $MESSAGE"
echo ""

response=$(curl -s -w "\n%{http_code}" -X POST "$WORKER_URL/send-message" \
  -H "Content-Type: application/json" \
  -d "{
    \"chatId\": $CHAT_IDS,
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
echo ""

# Parse results
if command -v jq &> /dev/null; then
  total_sent=$(echo "$body" | jq -r '.data.totalSent // 0')
  total_failed=$(echo "$body" | jq -r '.data.totalFailed // 0')

  echo "Summary:"
  echo "  ✓ Successfully sent: $total_sent"
  echo "  ✗ Failed: $total_failed"

  # Show individual results
  echo ""
  echo "Individual Results:"
  echo "$body" | jq -r '.data.results[] | "  Chat \(.chatId): \(if .success then "✓ Sent (Message ID: \(.messageId))" else "✗ Failed - \(.error)" end)"'
else
  echo "Note: Install 'jq' for formatted output"
fi

# Exit code based on response
if [ "$http_code" -eq 200 ]; then
  echo ""
  echo "✓ All messages sent successfully!"
  exit 0
elif [ "$http_code" -eq 207 ]; then
  echo ""
  echo "⚠ Partial success - some messages sent, some failed"
  exit 0
else
  echo ""
  echo "✗ Failed to send messages"
  exit 1
fi
