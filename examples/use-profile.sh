#!/bin/bash
#
# Use Profile Example
#
# This script demonstrates how to send messages using a stored profile,
# which simplifies the API call by not requiring bot token and chat IDs.
#
# Prerequisites:
#   - A profile must already exist (create one with create-profile.sh)
#
# Usage:
#   1. Edit the configuration variables below
#   2. Make the script executable: chmod +x use-profile.sh
#   3. Run the script: ./use-profile.sh
#

# ============================================================================
# Configuration
# ============================================================================

# Worker URL (change to your production URL)
WORKER_URL="http://localhost:8787"

# Profile ID to use (must already exist)
PROFILE_ID="my-production-bot"

# Message content
MESSAGE="Hello! This message is sent using a stored profile."

# ============================================================================
# Check if Profile Exists
# ============================================================================

echo "Checking if profile exists: $PROFILE_ID"
echo ""

profile_check=$(curl -s -w "\n%{http_code}" "$WORKER_URL/profiles/$PROFILE_ID")
profile_http_code=$(echo "$profile_check" | tail -n1)
profile_body=$(echo "$profile_check" | sed '$d')

if [ "$profile_http_code" -ne 200 ]; then
  echo "✗ Profile '$PROFILE_ID' not found"
  echo ""
  echo "Create the profile first:"
  echo "  curl -X POST $WORKER_URL/profiles \\"
  echo "    -H \"Content-Type: application/json\" \\"
  echo "    -d '{"
  echo "      \"id\": \"$PROFILE_ID\","
  echo "      \"chatIds\": [\"YOUR_CHAT_ID\"],"
  echo "      \"botToken\": \"YOUR_BOT_TOKEN\""
  echo "    }'"
  echo ""
  echo "Or run: ./create-profile.sh"
  exit 1
fi

echo "✓ Profile found!"
echo ""

# Show profile details (without bot token)
if command -v jq &> /dev/null; then
  echo "Profile details:"
  echo "$profile_body" | jq '.data'
  echo ""
fi

# ============================================================================
# Send Message Using Profile
# ============================================================================

echo "Sending message using profile: $PROFILE_ID"
echo "Message: $MESSAGE"
echo ""

response=$(curl -s -w "\n%{http_code}" -X POST "$WORKER_URL/send-message" \
  -H "Content-Type: application/json" \
  -d "{
    \"profileId\": \"$PROFILE_ID\",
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

if command -v jq &> /dev/null; then
  total_sent=$(echo "$body" | jq -r '.data.totalSent // 0')
  total_failed=$(echo "$body" | jq -r '.data.totalFailed // 0')

  echo ""
  echo "Summary:"
  echo "  ✓ Successfully sent: $total_sent"
  echo "  ✗ Failed: $total_failed"

  # Show individual results if available
  results=$(echo "$body" | jq -r '.data.results // []')
  if [ "$results" != "[]" ]; then
    echo ""
    echo "Individual Results:"
    echo "$body" | jq -r '.data.results[] | "  Chat \(.chatId): \(if .success then "✓ Sent (Message ID: \(.messageId))" else "✗ Failed - \(.error)" end)"'
  fi
fi

# Exit code based on response
if [ "$http_code" -eq 200 ]; then
  echo ""
  echo "✓ All messages sent successfully using profile!"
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
