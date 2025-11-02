/**
 * Message Forwarding Handler
 *
 * This module handles the POST /send-message endpoint for forwarding messages
 * via the Telegram Bot API. It supports:
 * - Single or multiple chat IDs
 * - Direct bot token or profile-based authentication
 * - Structured message content with formatting options
 * - Partial success handling (HTTP 207 Multi-Status)
 *
 * Request Flow:
 * 1. Parse and validate JSON request body
 * 2. Resolve chat IDs and bot token (from request or profile)
 * 3. Validate all inputs (chat IDs, bot token, content)
 * 4. Send messages via Telegram service
 * 5. Return appropriate HTTP status code:
 *    - 200: All messages sent successfully
 *    - 207: Partial success (some sends failed)
 *    - 400: Validation errors
 *    - 404: Profile not found
 *    - 500: Internal server error
 */

import type { Env, SendMessageRequest, ApiError, SendMessageResponse } from '../types';
import { validateBotToken, validateChatId, validateChatIds, validateProfileId, validateMessageContent } from '../utils/validation';
import { sendMessages } from '../services/telegram';
import { getProfileWithToken } from '../services/database';

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Parses and validates the request body
 *
 * @param request - Incoming HTTP request
 * @returns Parsed request body or null if invalid
 */
async function parseRequestBody(request: Request): Promise<SendMessageRequest | null> {
	try {
		const body = await request.json();
		return body as SendMessageRequest;
	} catch (error) {
		return null;
	}
}

/**
 * Normalizes chatId to always be an array
 *
 * @param chatId - Single chat ID or array of chat IDs
 * @returns Array of chat IDs
 */
function normalizeChatIds(chatId: string | string[]): string[] {
	return Array.isArray(chatId) ? chatId : [chatId];
}

/**
 * Creates a JSON response with appropriate status code
 *
 * @param data - Response data
 * @param status - HTTP status code
 * @returns HTTP Response object
 */
function jsonResponse(data: unknown, status: number): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: {
			'Content-Type': 'application/json',
		},
	});
}

// ============================================================================
// Main Handler
// ============================================================================

/**
 * Handles POST /send-message requests
 *
 * This handler processes requests to send Telegram messages via the Bot API.
 * It supports two authentication modes:
 * 1. Direct: Provide botToken and chatId in the request
 * 2. Profile-based: Provide profileId to use stored credentials
 *
 * Request Body:
 * {
 *   "chatId": "123456789" | ["123", "456"],       // Required if no profileId
 *   "botToken": "123456:ABC-DEF...",              // Required if no profileId
 *   "content": "text" | {"text": "...", ...},     // Required
 *   "profileId": "optional-profile-name"          // Optional
 * }
 *
 * Response Codes:
 * - 200: All messages sent successfully
 * - 207: Partial success (some sends failed)
 * - 400: Validation errors or missing required fields
 * - 404: Profile not found
 * - 500: Internal server error
 *
 * @param request - Incoming HTTP request
 * @param env - Cloudflare Worker environment with DB binding
 * @returns HTTP Response with send results
 *
 * @example
 * // Direct mode
 * POST /send-message
 * {
 *   "chatId": "123456789",
 *   "botToken": "123456:ABC...",
 *   "content": "Hello, world!"
 * }
 *
 * @example
 * // Profile mode
 * POST /send-message
 * {
 *   "profileId": "my-profile",
 *   "content": {
 *     "text": "<b>Alert!</b>",
 *     "parse_mode": "HTML"
 *   }
 * }
 *
 * @example
 * // Batch mode
 * POST /send-message
 * {
 *   "chatId": ["123", "456", "789"],
 *   "botToken": "123456:ABC...",
 *   "content": "Broadcast message"
 * }
 */
export async function handleSendMessage(request: Request, env: Env): Promise<Response> {
	// ========================================================================
	// Task 7.2: Implement request parsing and validation
	// ========================================================================

	// Parse request body
	const body = await parseRequestBody(request);
	if (!body) {
		const error: ApiError = {
			success: false,
			error: 'Invalid JSON in request body',
		};
		return jsonResponse(error, 400);
	}

	// Validate that content is provided
	if (!body.content) {
		const error: ApiError = {
			success: false,
			error: 'Missing required field: content',
		};
		return jsonResponse(error, 400);
	}

	// Validate message content
	const contentValidation = validateMessageContent(body.content);
	if (!contentValidation.valid) {
		const error: ApiError = {
			success: false,
			error: contentValidation.error || 'Invalid message content',
		};
		return jsonResponse(error, 400);
	}

	// ========================================================================
	// Task 7.3: Add logic to resolve profile ID if provided
	// ========================================================================

	let chatIds: string[];
	let botToken: string;

	if (body.profileId) {
		// Profile mode: Fetch profile from database
		const profileIdValidation = validateProfileId(body.profileId);
		if (!profileIdValidation.valid) {
			const error: ApiError = {
				success: false,
				error: profileIdValidation.error || 'Invalid profile ID',
			};
			return jsonResponse(error, 400);
		}

		// Fetch profile with token
		const profileResult = await getProfileWithToken(env.DB, body.profileId);
		if (!profileResult.success) {
			const error: ApiError = {
				success: false,
				error: `Profile not found: ${body.profileId}`,
			};
			return jsonResponse(error, 404);
		}

		// Parse chat_ids from JSON string
		try {
			chatIds = JSON.parse(profileResult.data.chat_ids);
		} catch (error) {
			const apiError: ApiError = {
				success: false,
				error: 'Failed to parse chat IDs from profile',
				details: error instanceof Error ? error.message : 'Unknown error',
			};
			return jsonResponse(apiError, 500);
		}

		botToken = profileResult.data.bot_token;

		// If chatId is also provided in profile mode, it's an error
		if (body.chatId) {
			const error: ApiError = {
				success: false,
				error: 'Cannot specify both profileId and chatId. Use profileId alone or provide chatId with botToken.',
			};
			return jsonResponse(error, 400);
		}

		// If botToken is also provided in profile mode, it's an error
		if (body.botToken) {
			const error: ApiError = {
				success: false,
				error: 'Cannot specify both profileId and botToken. Use profileId alone or provide chatId with botToken.',
			};
			return jsonResponse(error, 400);
		}
	} else {
		// Direct mode: Validate that both chatId and botToken are provided
		if (!body.chatId) {
			const error: ApiError = {
				success: false,
				error: 'Missing required field: chatId (or provide profileId instead)',
			};
			return jsonResponse(error, 400);
		}

		if (!body.botToken) {
			const error: ApiError = {
				success: false,
				error: 'Missing required field: botToken (or provide profileId instead)',
			};
			return jsonResponse(error, 400);
		}

		// ====================================================================
		// Task 7.4: Handle single vs multiple chat IDs
		// ====================================================================

		// Normalize chat IDs to array
		chatIds = normalizeChatIds(body.chatId);
		botToken = body.botToken;

		// Validate chat IDs
		const chatIdsValidation = validateChatIds(chatIds);
		if (!chatIdsValidation.valid) {
			const error: ApiError = {
				success: false,
				error: chatIdsValidation.error || 'Invalid chat ID(s)',
			};
			return jsonResponse(error, 400);
		}

		// Validate bot token
		const botTokenValidation = validateBotToken(botToken);
		if (!botTokenValidation.valid) {
			const error: ApiError = {
				success: false,
				error: botTokenValidation.error || 'Invalid bot token',
			};
			return jsonResponse(error, 400);
		}
	}

	// ========================================================================
	// Task 7.5: Call Telegram service to send messages
	// ========================================================================

	try {
		const sendResult = await sendMessages(botToken, chatIds, body.content);

		// ====================================================================
		// Task 7.6: Format success responses with message details
		// Task 7.7: Format error responses for validation/API failures
		// Task 7.8: Implement HTTP 207 Multi-Status for partial batch failures
		// ====================================================================

		// Determine HTTP status code based on results
		let statusCode: number;
		if (sendResult.totalFailed === 0) {
			// All messages sent successfully
			statusCode = 200;
		} else if (sendResult.totalSent > 0) {
			// Partial success
			statusCode = 207; // Multi-Status
		} else {
			// All messages failed
			statusCode = 500;
		}

		// Return structured response
		const response: SendMessageResponse = {
			results: sendResult.results,
			totalSent: sendResult.totalSent,
			totalFailed: sendResult.totalFailed,
		};

		return jsonResponse({ success: true, data: response }, statusCode);
	} catch (error) {
		// Unexpected error during sending
		const apiError: ApiError = {
			success: false,
			error: 'Failed to send messages',
			details: error instanceof Error ? error.message : 'Unknown error occurred',
		};
		return jsonResponse(apiError, 500);
	}
}
