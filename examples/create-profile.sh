#!/bin/bash
#
# Create Profile Example
#
# This script demonstrates how to create a reusable profile that stores
# bot token and chat IDs for simplified message sending.
#
# Usage:
#   1. Edit the configuration variables below
#   2. Make the script executable: chmod +x create-profile.sh
#   3. Run the script: ./create-profile.sh
#

# ============================================================================
# Configuration
# ============================================================================

# Worker URL (change to your production URL)
WORKER_URL="http://localhost:8787"

# Profile ID (alphanumeric with hyphens/underscores, 1-64 characters)
PROFILE_ID="my-production-bot"

# Your Telegram bot token (get from @BotFather)
BOT_TOKEN="123456:ABC-DEF1234567890abcdefGHIJKLMNOPQRSTUVWXYZ"

# Array of chat IDs for this profile
# Format: ["chat1", "chat2", "chat3"]
CHAT_IDS='["123456789", "-987654321"]'

# ============================================================================
# Create Profile
# ============================================================================

echo "Creating profile: $PROFILE_ID"
echo "Chat IDs: $CHAT_IDS"
echo ""

response=$(curl -s -w "\n%{http_code}" -X POST "$WORKER_URL/profiles" \
  -H "Content-Type: application/json" \
  -d "{
    \"id\": \"$PROFILE_ID\",
    \"chatIds\": $CHAT_IDS,
    \"botToken\": \"$BOT_TOKEN\"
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

if [ "$http_code" -eq 201 ]; then
  echo ""
  echo "✓ Profile created successfully!"
  echo ""
  echo "You can now use this profile by specifying:"
  echo "  \"profileId\": \"$PROFILE_ID\""
  echo ""
  echo "Example usage:"
  echo "  curl -X POST $WORKER_URL/send-message \\"
  echo "    -H \"Content-Type: application/json\" \\"
  echo "    -d '{"
  echo "      \"profileId\": \"$PROFILE_ID\","
  echo "      \"content\": \"Message using profile!\""
  echo "    }'"
  exit 0
elif [ "$http_code" -eq 400 ]; then
  echo ""
  error_msg=$(echo "$body" | jq -r '.error // "Unknown error"')
  if [[ "$error_msg" == *"already exists"* ]]; then
    echo "⚠ Profile already exists. Use PUT to update it instead."
    echo ""
    echo "Update example:"
    echo "  curl -X PUT $WORKER_URL/profiles/$PROFILE_ID \\"
    echo "    -H \"Content-Type: application/json\" \\"
    echo "    -d '{\"chatIds\": [\"new-chat-id\"]}'"
  else
    echo "✗ Failed to create profile: $error_msg"
  fi
  exit 1
else
  echo ""
  echo "✗ Failed to create profile"
  exit 1
fi
