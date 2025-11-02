/**
 * Telegram API Client Service
 *
 * This module provides functions to interact with the Telegram Bot API,
 * including sending messages to single or multiple chat IDs.
 *
 * Features:
 * - Send messages to single chat ID
 * - Send messages to multiple chat IDs in parallel
 * - Support for both plain text and structured message content
 * - Token sanitization in error messages for security
 * - Comprehensive error handling for API failures
 */

import type { MessageContent, SendResult, SendMessageResponse, TelegramApiResponse, TelegramMessage, TelegramSendMessageParams } from '../types';

// ============================================================================
// Constants
// ============================================================================

/**
 * Base URL for Telegram Bot API
 */
const TELEGRAM_API_BASE_URL = 'https://api.telegram.org';

/**
 * Number of characters to show at start and end of token when sanitizing
 */
const TOKEN_SANITIZE_CHARS = 4;

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Sanitizes a bot token for safe display in error messages
 *
 * Shows only the first and last few characters, replacing the middle with asterisks.
 * This prevents token leakage in logs while maintaining debuggability.
 *
 * @param token - The bot token to sanitize
 * @returns Sanitized token string (e.g., "1234****5678")
 *
 * @example
 * sanitizeToken("123456789:ABCdefGHIjklMNOpqrsTUVwxyz123456789")
 * // Returns: "1234****6789"
 */
function sanitizeToken(token: string): string {
	if (token.length <= TOKEN_SANITIZE_CHARS * 2) {
		return '****';
	}
	const start = token.slice(0, TOKEN_SANITIZE_CHARS);
	const end = token.slice(-TOKEN_SANITIZE_CHARS);
	return `${start}****${end}`;
}

/**
 * Builds Telegram API URL for a specific method
 *
 * @param botToken - The bot token to use for authentication
 * @param method - The Telegram Bot API method name (e.g., "sendMessage")
 * @returns Complete API URL
 */
function buildApiUrl(botToken: string, method: string): string {
	return `${TELEGRAM_API_BASE_URL}/bot${botToken}/${method}`;
}

/**
 * Converts MessageContent to Telegram API parameters
 *
 * @param content - Message content (string or MessageContent object)
 * @param chatId - Chat ID to send to
 * @returns Telegram API parameters object
 */
function contentToParams(content: string | MessageContent, chatId: string): TelegramSendMessageParams {
	if (typeof content === 'string') {
		return {
			chat_id: chatId,
			text: content,
		};
	}

	return {
		chat_id: chatId,
		text: content.text,
		parse_mode: content.parse_mode,
		disable_web_page_preview: content.disable_web_page_preview,
		disable_notification: content.disable_notification,
	};
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * Sends a message to a single Telegram chat using the Bot API
 *
 * This function makes a direct HTTP request to the Telegram Bot API's sendMessage endpoint.
 * It handles both plain text messages and structured message content with formatting options.
 *
 * @param botToken - Telegram bot token for authentication
 * @param chatId - Target chat ID to send message to
 * @param content - Message content (string or MessageContent object with formatting)
 * @returns SendResult with success status, message ID (if successful), or error details
 *
 * @example
 * // Send plain text message
 * const result = await sendMessage(token, "123456789", "Hello!");
 *
 * @example
 * // Send formatted message
 * const result = await sendMessage(token, "123456789", {
 *   text: "<b>Hello!</b>",
 *   parse_mode: "HTML",
 *   disable_notification: true
 * });
 */
export async function sendMessage(botToken: string, chatId: string, content: string | MessageContent): Promise<SendResult> {
	const url = buildApiUrl(botToken, 'sendMessage');
	const params = contentToParams(content, chatId);

	try {
		const response = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(params),
		});

		const data = (await response.json()) as TelegramApiResponse<TelegramMessage>;

		if (!data.ok) {
			// Telegram API returned an error
			return {
				chatId,
				success: false,
				error: data.description || `Telegram API error (code: ${data.error_code || 'unknown'})`,
			};
		}

		// Success - extract message ID from result
		return {
			chatId,
			success: true,
			messageId: data.result?.message_id,
		};
	} catch (error) {
		// Network or parsing error
		const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
		return {
			chatId,
			success: false,
			error: `Failed to send message: ${errorMessage} (token: ${sanitizeToken(botToken)})`,
		};
	}
}

/**
 * Sends a message to multiple Telegram chats in parallel
 *
 * This function sends the same message to multiple chat IDs concurrently using Promise.all().
 * Each send operation is independent, so failures in one chat don't affect others.
 *
 * The response includes individual results for each chat ID, along with aggregate counts
 * of successful and failed sends.
 *
 * @param botToken - Telegram bot token for authentication
 * @param chatIds - Array of target chat IDs to send message to
 * @param content - Message content (string or MessageContent object with formatting)
 * @returns SendMessageResponse with results for each chat and summary counts
 *
 * @example
 * const response = await sendMessages(
 *   token,
 *   ["123456789", "-987654321"],
 *   "Broadcast message"
 * );
 * console.log(`Sent: ${response.totalSent}, Failed: ${response.totalFailed}`);
 */
export async function sendMessages(botToken: string, chatIds: string[], content: string | MessageContent): Promise<SendMessageResponse> {
	// Send to all chat IDs in parallel
	const sendPromises = chatIds.map((chatId) => sendMessage(botToken, chatId, content));

	const results = await Promise.all(sendPromises);

	// Calculate summary counts
	const totalSent = results.filter((r) => r.success).length;
	const totalFailed = results.filter((r) => !r.success).length;

	return {
		results,
		totalSent,
		totalFailed,
	};
}
