# Validation Utilities Reference

Quick reference guide for using the validation functions in `src/utils/validation.ts`.

## Import

```typescript
import {
  validateBotToken,
  validateChatId,
  validateChatIds,
  validateProfileId,
  validateMessageContent,
} from './utils/validation';
```

## Functions

### validateBotToken(token: string): ValidationResult

Validates a Telegram bot token format.

**Format:** `{bot_id}:{35-character-token}`

**Examples:**
```typescript
// Valid
validateBotToken("123456789:ABCdefGHIjklMNOpqrsTUVwxyz123456789")
// => { valid: true }

// Invalid - wrong format
validateBotToken("invalid-token")
// => { valid: false, error: "Invalid bot token format..." }

// Invalid - token too short
validateBotToken("123:SHORT")
// => { valid: false, error: "Invalid bot token format..." }
```

**Rules:**
- Bot ID must be numeric (any length)
- Token must be exactly 35 characters
- Token can contain: A-Z, a-z, 0-9, hyphens, underscores

---

### validateChatId(chatId: string): ValidationResult

Validates a single Telegram chat ID.

**Format:** Numeric string (positive or negative)

**Examples:**
```typescript
// Valid - positive
validateChatId("123456789")
// => { valid: true }

// Valid - negative
validateChatId("-987654321")
// => { valid: true }

// Invalid - not numeric
validateChatId("abc123")
// => { valid: false, error: "Invalid chat ID format..." }

// Invalid - outside safe integer range
validateChatId("9007199254740992")
// => { valid: false, error: "Chat ID is outside the safe integer range" }
```

**Rules:**
- Must be a string
- Must be numeric (digits only, optional leading minus)
- Must be within JavaScript's safe integer range

---

### validateChatIds(chatIds: string[]): ValidationResult

Validates an array of Telegram chat IDs.

**Format:** Array of numeric strings

**Examples:**
```typescript
// Valid
validateChatIds(["123456789", "-987654321"])
// => { valid: true }

// Invalid - empty array
validateChatIds([])
// => { valid: false, error: "Chat IDs array must contain at least one chat ID" }

// Invalid - contains invalid chat ID
validateChatIds(["123", "invalid", "456"])
// => { valid: false, error: "Invalid chat ID at index 1: ..." }
```

**Rules:**
- Must be an array
- Must contain at least one element
- Each element must pass `validateChatId()` rules

---

### validateProfileId(profileId: string): ValidationResult

Validates a profile ID format.

**Format:** Alphanumeric with hyphens and underscores (1-64 chars)

**Examples:**
```typescript
// Valid
validateProfileId("my-profile")
// => { valid: true }

validateProfileId("profile_123")
// => { valid: true }

// Invalid - starts with non-alphanumeric
validateProfileId("-invalid")
// => { valid: false, error: "Invalid profile ID format..." }

// Invalid - contains special character
validateProfileId("profile@123")
// => { valid: false, error: "Invalid profile ID format..." }

// Invalid - too long
validateProfileId("a".repeat(65))
// => { valid: false, error: "Invalid profile ID format..." }
```

**Rules:**
- Must be a string
- Must start with alphanumeric character (A-Z, a-z, 0-9)
- Can contain: A-Z, a-z, 0-9, hyphens, underscores
- Length: 1-64 characters

---

### validateMessageContent(content: string | MessageContent): ValidationResult

Validates message content for Telegram sendMessage API.

**Format:** String or MessageContent object

**Examples:**
```typescript
// Valid - simple string
validateMessageContent("Hello, world!")
// => { valid: true }

// Valid - MessageContent object
validateMessageContent({
  text: "Hello, world!",
  parse_mode: "HTML",
  disable_web_page_preview: true
})
// => { valid: true }

// Invalid - empty string
validateMessageContent("")
// => { valid: false, error: "Message content is required" }

// Invalid - too long
validateMessageContent("a".repeat(4097))
// => { valid: false, error: "Message text exceeds maximum length..." }

// Invalid - invalid parse_mode
validateMessageContent({
  text: "Hello",
  parse_mode: "Invalid"
})
// => { valid: false, error: "Invalid parse_mode..." }
```

**Rules for string:**
- Must not be empty
- Must not be whitespace-only
- Maximum length: 4096 characters

**Rules for MessageContent object:**
- Must have `text` property (string)
- Text must follow string rules above
- `parse_mode` (optional): must be 'HTML', 'Markdown', or 'MarkdownV2'
- `disable_web_page_preview` (optional): must be boolean
- `disable_notification` (optional): must be boolean

---

## Return Type

All validation functions return a `ValidationResult`:

```typescript
interface ValidationResult {
  valid: boolean;   // true if validation passed
  error?: string;   // descriptive error message if validation failed
}
```

## Usage Pattern

```typescript
const result = validateBotToken(token);
if (!result.valid) {
  // Handle validation error
  return { success: false, error: result.error };
}
// Proceed with validated input
```

## Error Messages

All validation functions provide descriptive error messages that include:
- What went wrong
- Expected format
- Example of valid input (when applicable)

This makes debugging easier and provides clear feedback to API consumers.
