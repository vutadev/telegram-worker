/**
 * Type Definitions for Telegram Worker
 *
 * This file contains all TypeScript type definitions for the Telegram forwarding service,
 * including request/response types, database models, and Telegram API types.
 */

// ============================================================================
// Request Types
// ============================================================================

/**
 * Message content can be either:
 * - Simple string for plain text messages
 * - Object with text and optional formatting/features
 */
export interface MessageContent {
	text: string;
	parse_mode?: 'HTML' | 'Markdown' | 'MarkdownV2';
	disable_web_page_preview?: boolean;
	disable_notification?: boolean;
}

/**
 * Request to send a message via Telegram Bot API
 *
 * @property chatId - Single chat ID or array of chat IDs to send to
 * @property botToken - Optional bot token (required if profileId not provided)
 * @property content - Message content (string or structured object)
 * @property profileId - Optional profile ID to use stored credentials
 */
export interface SendMessageRequest {
	chatId: string | string[];
	botToken?: string;
	content: string | MessageContent;
	profileId?: string;
}

// ============================================================================
// Database Types
// ============================================================================

/**
 * Profile stored in D1 database
 * Represents a reusable combination of chat IDs and bot token
 *
 * Database schema:
 * CREATE TABLE profiles (
 *   id TEXT PRIMARY KEY,
 *   chat_ids TEXT NOT NULL,  -- JSON array
 *   bot_token TEXT NOT NULL,
 *   created_at INTEGER NOT NULL,
 *   updated_at INTEGER NOT NULL
 * );
 */
export interface Profile {
	id: string;
	chat_ids: string; // JSON-stringified array of chat IDs
	bot_token: string;
	created_at: number; // Unix timestamp
	updated_at: number; // Unix timestamp
}

/**
 * Parsed profile with chat_ids as array (for application use)
 */
export interface ParsedProfile {
	id: string;
	chatIds: string[];
	botToken: string;
	createdAt: number;
	updatedAt: number;
}

/**
 * Request to create or update a profile
 */
export interface ProfileRequest {
	id: string;
	chatIds: string[];
	botToken: string;
}

// ============================================================================
// API Response Types
// ============================================================================

/**
 * Success response wrapper
 * @template T - The type of data being returned
 */
export interface ApiResponse<T> {
	success: true;
	data: T;
}

/**
 * Error response with details
 */
export interface ApiError {
	success: false;
	error: string;
	details?: unknown;
}

/**
 * Union type for all API responses
 */
export type ApiResult<T> = ApiResponse<T> | ApiError;

/**
 * Response from sending a message to a single chat
 */
export interface SendResult {
	chatId: string;
	success: boolean;
	messageId?: number;
	error?: string;
}

/**
 * Response from sending messages (possibly to multiple chats)
 */
export interface SendMessageResponse {
	results: SendResult[];
	totalSent: number;
	totalFailed: number;
}

// ============================================================================
// Telegram Bot API Types
// ============================================================================

/**
 * Telegram Bot API response structure
 * Based on official Telegram Bot API documentation
 *
 * @see https://core.telegram.org/bots/api#making-requests
 */
export interface TelegramApiResponse<T = unknown> {
	ok: boolean;
	result?: T;
	error_code?: number;
	description?: string;
	parameters?: {
		migrate_to_chat_id?: number;
		retry_after?: number;
	};
}

/**
 * Telegram Message object (subset of fields we care about)
 * @see https://core.telegram.org/bots/api#message
 */
export interface TelegramMessage {
	message_id: number;
	from?: TelegramUser;
	chat: TelegramChat;
	date: number;
	text?: string;
}

/**
 * Telegram User object (subset)
 * @see https://core.telegram.org/bots/api#user
 */
export interface TelegramUser {
	id: number;
	is_bot: boolean;
	first_name: string;
	last_name?: string;
	username?: string;
}

/**
 * Telegram Chat object (subset)
 * @see https://core.telegram.org/bots/api#chat
 */
export interface TelegramChat {
	id: number;
	type: 'private' | 'group' | 'supergroup' | 'channel';
	title?: string;
	username?: string;
	first_name?: string;
	last_name?: string;
}

/**
 * Parameters for Telegram sendMessage API call
 * @see https://core.telegram.org/bots/api#sendmessage
 */
export interface TelegramSendMessageParams {
	chat_id: string | number;
	text: string;
	parse_mode?: 'HTML' | 'Markdown' | 'MarkdownV2';
	disable_web_page_preview?: boolean;
	disable_notification?: boolean;
	reply_to_message_id?: number;
}

// ============================================================================
// Validation Types
// ============================================================================

/**
 * Validation result
 */
export interface ValidationResult {
	valid: boolean;
	error?: string;
}

// ============================================================================
// Cloudflare Worker Environment
// ============================================================================

/**
 * Cloudflare Worker environment bindings
 */
export interface Env {
	// D1 Database binding
	DB: D1Database;

	// API authentication token (required)
	API_TOKEN: string;

	// Optional environment variables (can be overridden by request)
	TELEGRAM_BOT_TOKEN?: string;
	TELEGRAM_API_ID?: string;
	TELEGRAM_API_HASH?: string;
	FORWARD_TO_CHAT_ID?: string;
}
