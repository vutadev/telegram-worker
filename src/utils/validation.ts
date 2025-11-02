/**
 * Validation Utilities for Telegram Worker
 *
 * This module provides pure validation functions for all input types,
 * including bot tokens, chat IDs, profile IDs, and message content.
 *
 * All validation functions return a ValidationResult object with:
 * - valid: boolean indicating if the input passes validation
 * - error: optional string with a descriptive error message if validation fails
 */

import type { MessageContent, ValidationResult } from '../types';

// ============================================================================
// Constants
// ============================================================================

/**
 * Telegram Bot Token format: {bot_id}:{token}
 * - bot_id: numeric string (any length)
 * - token: exactly 35 characters, alphanumeric with hyphens and underscores
 *
 * Example: 123456789:ABCdefGHIjklMNOpqrsTUVwxyz123456789
 */
const BOT_TOKEN_PATTERN = /^\d+:[A-Za-z0-9_-]{35}$/;

/**
 * Chat ID format: numeric string (positive or negative)
 * - Can be positive (user, group, channel) or negative (group, supergroup)
 * - Must be a valid integer within JavaScript's safe integer range
 *
 * Examples: "123456789", "-987654321"
 */
const CHAT_ID_PATTERN = /^-?\d+$/;

/**
 * Profile ID format: alphanumeric with hyphens and underscores
 * - Must start with alphanumeric character
 * - Can contain letters, numbers, hyphens, and underscores
 * - Minimum length: 1 character
 * - Maximum length: 64 characters (reasonable limit)
 *
 * Examples: "default", "my-profile", "profile_123", "prod-bot-1"
 */
const PROFILE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

/**
 * Maximum message text length for Telegram API
 * @see https://core.telegram.org/bots/api#sendmessage
 */
const MAX_MESSAGE_LENGTH = 4096;

/**
 * Maximum safe integer value for JavaScript
 * Used to validate chat IDs are within safe range
 */
const MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER;
const MIN_SAFE_INTEGER = Number.MIN_SAFE_INTEGER;

// ============================================================================
// Validation Functions
// ============================================================================

/**
 * Validates a Telegram bot token format
 *
 * @param token - The bot token to validate
 * @returns ValidationResult indicating if token is valid
 *
 * @example
 * validateBotToken("123456789:ABCdefGHIjklMNOpqrsTUVwxyz123456789") // { valid: true }
 * validateBotToken("invalid") // { valid: false, error: "..." }
 */
export function validateBotToken(token: string): ValidationResult {
	// Check if token is provided
	if (!token) {
		return {
			valid: false,
			error: 'Bot token is required',
		};
	}

	// Check if token is a string
	if (typeof token !== 'string') {
		return {
			valid: false,
			error: 'Bot token must be a string',
		};
	}

	// Check if token matches the expected pattern
	if (!BOT_TOKEN_PATTERN.test(token)) {
		return {
			valid: false,
			error:
				'Invalid bot token format. Expected format: {bot_id}:{35-character-token} (e.g., 123456789:ABCdefGHIjklMNOpqrsTUVwxyz123456789)',
		};
	}

	return { valid: true };
}

/**
 * Validates a single Telegram chat ID
 *
 * Chat IDs must be numeric strings representing valid integers.
 * They can be positive (user, group, channel) or negative (group, supergroup).
 *
 * @param chatId - The chat ID to validate
 * @returns ValidationResult indicating if chat ID is valid
 *
 * @example
 * validateChatId("123456789") // { valid: true }
 * validateChatId("-987654321") // { valid: true }
 * validateChatId("abc") // { valid: false, error: "..." }
 */
export function validateChatId(chatId: string): ValidationResult {
	// Check if chat ID is provided
	if (!chatId) {
		return {
			valid: false,
			error: 'Chat ID is required',
		};
	}

	// Check if chat ID is a string
	if (typeof chatId !== 'string') {
		return {
			valid: false,
			error: 'Chat ID must be a string',
		};
	}

	// Check if chat ID matches the numeric pattern
	if (!CHAT_ID_PATTERN.test(chatId)) {
		return {
			valid: false,
			error: 'Invalid chat ID format. Chat ID must be a numeric string (e.g., "123456789" or "-987654321")',
		};
	}

	// Check if chat ID is within safe integer range
	const numericValue = parseInt(chatId, 10);
	if (numericValue > MAX_SAFE_INTEGER || numericValue < MIN_SAFE_INTEGER) {
		return {
			valid: false,
			error: 'Chat ID is outside the safe integer range',
		};
	}

	return { valid: true };
}

/**
 * Validates an array of Telegram chat IDs
 *
 * All chat IDs in the array must be valid according to validateChatId rules.
 * The array must not be empty.
 *
 * @param chatIds - Array of chat IDs to validate
 * @returns ValidationResult indicating if all chat IDs are valid
 *
 * @example
 * validateChatIds(["123456789", "-987654321"]) // { valid: true }
 * validateChatIds([]) // { valid: false, error: "..." }
 * validateChatIds(["123", "invalid"]) // { valid: false, error: "..." }
 */
export function validateChatIds(chatIds: string[]): ValidationResult {
	// Check if array is provided
	if (!chatIds) {
		return {
			valid: false,
			error: 'Chat IDs array is required',
		};
	}

	// Check if it's actually an array
	if (!Array.isArray(chatIds)) {
		return {
			valid: false,
			error: 'Chat IDs must be an array',
		};
	}

	// Check if array is not empty
	if (chatIds.length === 0) {
		return {
			valid: false,
			error: 'Chat IDs array must contain at least one chat ID',
		};
	}

	// Validate each chat ID in the array
	for (let i = 0; i < chatIds.length; i++) {
		const result = validateChatId(chatIds[i]);
		if (!result.valid) {
			return {
				valid: false,
				error: `Invalid chat ID at index ${i}: ${result.error}`,
			};
		}
	}

	return { valid: true };
}

/**
 * Validates a profile ID format
 *
 * Profile IDs must:
 * - Start with an alphanumeric character
 * - Contain only letters, numbers, hyphens, and underscores
 * - Be between 1 and 64 characters long
 *
 * @param profileId - The profile ID to validate
 * @returns ValidationResult indicating if profile ID is valid
 *
 * @example
 * validateProfileId("my-profile") // { valid: true }
 * validateProfileId("profile_123") // { valid: true }
 * validateProfileId("-invalid") // { valid: false, error: "..." }
 */
export function validateProfileId(profileId: string): ValidationResult {
	// Check if profile ID is provided
	if (!profileId) {
		return {
			valid: false,
			error: 'Profile ID is required',
		};
	}

	// Check if profile ID is a string
	if (typeof profileId !== 'string') {
		return {
			valid: false,
			error: 'Profile ID must be a string',
		};
	}

	// Check if profile ID matches the expected pattern
	if (!PROFILE_ID_PATTERN.test(profileId)) {
		return {
			valid: false,
			error:
				'Invalid profile ID format. Must start with alphanumeric character and contain only letters, numbers, hyphens, and underscores (max 64 characters)',
		};
	}

	return { valid: true };
}

/**
 * Validates message content for Telegram sendMessage API
 *
 * Message content can be:
 * - A simple string (plain text)
 * - A MessageContent object with text and optional formatting
 *
 * Validation checks:
 * - Text is present and non-empty
 * - Text length does not exceed 4096 characters (Telegram API limit)
 * - If MessageContent object, parse_mode is valid (if provided)
 *
 * @param content - Message content to validate (string or MessageContent object)
 * @returns ValidationResult indicating if content is valid
 *
 * @example
 * validateMessageContent("Hello!") // { valid: true }
 * validateMessageContent({ text: "Hello!", parse_mode: "HTML" }) // { valid: true }
 * validateMessageContent("") // { valid: false, error: "..." }
 */
export function validateMessageContent(content: string | MessageContent): ValidationResult {
	// Check if content is provided
	if (!content) {
		return {
			valid: false,
			error: 'Message content is required',
		};
	}

	// Extract text based on content type
	let text: string;
	let parseMode: string | undefined;

	if (typeof content === 'string') {
		text = content;
	} else if (typeof content === 'object' && content !== null) {
		// Validate MessageContent object structure
		if (!('text' in content)) {
			return {
				valid: false,
				error: 'Message content object must have a "text" property',
			};
		}

		text = content.text;
		parseMode = content.parse_mode;

		// Validate parse_mode if provided
		if (parseMode !== undefined) {
			const validParseModes = ['HTML', 'Markdown', 'MarkdownV2'];
			if (!validParseModes.includes(parseMode)) {
				return {
					valid: false,
					error: `Invalid parse_mode. Must be one of: ${validParseModes.join(', ')}`,
				};
			}
		}

		// Validate boolean fields if provided
		if ('disable_web_page_preview' in content && typeof content.disable_web_page_preview !== 'boolean') {
			return {
				valid: false,
				error: 'disable_web_page_preview must be a boolean',
			};
		}

		if ('disable_notification' in content && typeof content.disable_notification !== 'boolean') {
			return {
				valid: false,
				error: 'disable_notification must be a boolean',
			};
		}
	} else {
		return {
			valid: false,
			error: 'Message content must be a string or MessageContent object',
		};
	}

	// Check if text is a string
	if (typeof text !== 'string') {
		return {
			valid: false,
			error: 'Message text must be a string',
		};
	}

	// Check if text is not empty
	if (text.trim().length === 0) {
		return {
			valid: false,
			error: 'Message text cannot be empty',
		};
	}

	// Check text length (Telegram API limit)
	if (text.length > MAX_MESSAGE_LENGTH) {
		return {
			valid: false,
			error: `Message text exceeds maximum length of ${MAX_MESSAGE_LENGTH} characters (current: ${text.length})`,
		};
	}

	return { valid: true };
}
