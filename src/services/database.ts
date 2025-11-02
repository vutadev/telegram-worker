/**
 * Database Service for Profile Management
 *
 * This module provides CRUD operations for managing Telegram bot profiles
 * stored in Cloudflare D1 database. Each profile contains a set of chat IDs
 * and a bot token that can be reused for sending messages.
 *
 * Features:
 * - Create, read, update, and delete profiles
 * - Automatic timestamp management (created_at, updated_at)
 * - JSON serialization/deserialization for chat_ids array
 * - Pagination support for listing profiles
 * - Security: bot_token excluded from responses
 * - Comprehensive error handling for database operations
 */

import type { ApiResult, Profile } from '../types';

// ============================================================================
// Constants
// ============================================================================

/**
 * Default pagination limit for listProfiles
 */
const DEFAULT_LIST_LIMIT = 50;

/**
 * Maximum pagination limit to prevent excessive memory usage
 */
const MAX_LIST_LIMIT = 1000;

/**
 * Default pagination offset
 */
const DEFAULT_LIST_OFFSET = 0;

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Creates a sanitized profile response without exposing the bot token
 *
 * For security reasons, we never return the bot token in API responses.
 * This function creates a profile object with the token field omitted.
 *
 * @param profile - Raw profile from database
 * @returns Profile without bot_token field
 */
function sanitizeProfileResponse(profile: Profile): Omit<Profile, 'bot_token'> {
	const { bot_token, ...sanitized } = profile;
	return sanitized;
}

/**
 * Gets current Unix timestamp in milliseconds
 *
 * @returns Current timestamp
 */
function getCurrentTimestamp(): number {
	return Date.now();
}

// ============================================================================
// Database Operations
// ============================================================================

/**
 * Creates a new profile in the database
 *
 * Stores a profile with the given ID, chat IDs, and bot token.
 * The chat_ids array is serialized to JSON for storage.
 * Automatically sets created_at and updated_at timestamps.
 *
 * @param db - D1 Database instance
 * @param id - Unique profile identifier
 * @param chatIds - Array of chat IDs to associate with this profile
 * @param botToken - Telegram bot token for this profile
 * @returns ApiResult with sanitized profile (without bot_token) or error
 *
 * @example
 * const result = await createProfile(
 *   env.DB,
 *   "my-profile",
 *   ["123456789", "-987654321"],
 *   "123456789:ABCdefGHIjklMNOpqrsTUVwxyz123456789"
 * );
 */
export async function createProfile(db: D1Database, id: string, chatIds: string[], botToken: string): Promise<ApiResult<Omit<Profile, 'bot_token'>>> {
	try {
		const timestamp = getCurrentTimestamp();
		const chatIdsJson = JSON.stringify(chatIds);

		// Insert new profile
		const result = await db
			.prepare('INSERT INTO profiles (id, chat_ids, bot_token, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
			.bind(id, chatIdsJson, botToken, timestamp, timestamp)
			.run();

		if (!result.success) {
			return {
				success: false,
				error: 'Failed to create profile in database',
				details: result.error || 'Unknown database error',
			};
		}

		// Return the created profile (without bot_token for security)
		const profile: Profile = {
			id,
			chat_ids: chatIdsJson,
			bot_token: botToken,
			created_at: timestamp,
			updated_at: timestamp,
		};

		return {
			success: true,
			data: sanitizeProfileResponse(profile),
		};
	} catch (error) {
		const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
		return {
			success: false,
			error: 'Failed to create profile',
			details: errorMessage,
		};
	}
}

/**
 * Retrieves a profile by ID from the database
 *
 * Fetches a single profile with the given ID. The bot_token is retrieved
 * from the database but excluded from the response for security.
 *
 * @param db - D1 Database instance
 * @param id - Profile ID to retrieve
 * @returns ApiResult with sanitized profile (without bot_token) or error
 *
 * @example
 * const result = await getProfile(env.DB, "my-profile");
 * if (result.success) {
 *   console.log(result.data.id, result.data.chat_ids);
 * }
 */
export async function getProfile(db: D1Database, id: string): Promise<ApiResult<Omit<Profile, 'bot_token'>>> {
	try {
		const result = await db.prepare('SELECT id, chat_ids, created_at, updated_at FROM profiles WHERE id = ?').bind(id).first<Omit<Profile, 'bot_token'>>();

		if (!result) {
			return {
				success: false,
				error: `Profile not found: ${id}`,
			};
		}

		return {
			success: true,
			data: result,
		};
	} catch (error) {
		const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
		return {
			success: false,
			error: 'Failed to retrieve profile',
			details: errorMessage,
		};
	}
}

/**
 * Retrieves a profile with bot_token for internal use
 *
 * This is an internal function that includes the bot_token in the response.
 * It should only be used when the token is needed for sending messages,
 * never for API responses to clients.
 *
 * @param db - D1 Database instance
 * @param id - Profile ID to retrieve
 * @returns ApiResult with complete profile including bot_token or error
 * @internal
 */
export async function getProfileWithToken(db: D1Database, id: string): Promise<ApiResult<Profile>> {
	try {
		const result = await db.prepare('SELECT * FROM profiles WHERE id = ?').bind(id).first<Profile>();

		if (!result) {
			return {
				success: false,
				error: `Profile not found: ${id}`,
			};
		}

		return {
			success: true,
			data: result,
		};
	} catch (error) {
		const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
		return {
			success: false,
			error: 'Failed to retrieve profile',
			details: errorMessage,
		};
	}
}

/**
 * Lists all profiles with pagination support
 *
 * Retrieves a paginated list of profiles from the database.
 * Bot tokens are excluded from all results for security.
 *
 * @param db - D1 Database instance
 * @param limit - Maximum number of profiles to return (default: 50, max: 1000)
 * @param offset - Number of profiles to skip for pagination (default: 0)
 * @returns ApiResult with array of sanitized profiles or error
 *
 * @example
 * // Get first 10 profiles
 * const result = await listProfiles(env.DB, 10, 0);
 *
 * @example
 * // Get next 10 profiles (page 2)
 * const result = await listProfiles(env.DB, 10, 10);
 */
export async function listProfiles(db: D1Database, limit: number = DEFAULT_LIST_LIMIT, offset: number = DEFAULT_LIST_OFFSET): Promise<ApiResult<Omit<Profile, 'bot_token'>[]>> {
	try {
		// Validate and cap limit
		const validatedLimit = Math.min(Math.max(1, limit), MAX_LIST_LIMIT);
		const validatedOffset = Math.max(0, offset);

		const result = await db
			.prepare('SELECT id, chat_ids, created_at, updated_at FROM profiles ORDER BY created_at DESC LIMIT ? OFFSET ?')
			.bind(validatedLimit, validatedOffset)
			.all<Omit<Profile, 'bot_token'>>();

		if (!result.success) {
			return {
				success: false,
				error: 'Failed to list profiles',
				details: result.error || 'Unknown database error',
			};
		}

		return {
			success: true,
			data: result.results || [],
		};
	} catch (error) {
		const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
		return {
			success: false,
			error: 'Failed to list profiles',
			details: errorMessage,
		};
	}
}

/**
 * Updates an existing profile in the database
 *
 * Updates chat IDs and/or bot token for an existing profile.
 * At least one of chatIds or botToken must be provided.
 * Automatically updates the updated_at timestamp.
 *
 * @param db - D1 Database instance
 * @param id - Profile ID to update
 * @param chatIds - Optional new array of chat IDs
 * @param botToken - Optional new bot token
 * @returns ApiResult with updated sanitized profile (without bot_token) or error
 *
 * @example
 * // Update only chat IDs
 * const result = await updateProfile(env.DB, "my-profile", ["111", "222"]);
 *
 * @example
 * // Update both chat IDs and bot token
 * const result = await updateProfile(
 *   env.DB,
 *   "my-profile",
 *   ["111", "222"],
 *   "new-token"
 * );
 */
export async function updateProfile(db: D1Database, id: string, chatIds?: string[], botToken?: string): Promise<ApiResult<Omit<Profile, 'bot_token'>>> {
	try {
		// Check if profile exists first
		const existingResult = await getProfile(db, id);
		if (!existingResult.success) {
			return existingResult;
		}

		const timestamp = getCurrentTimestamp();
		const updates: string[] = [];
		const bindings: (string | number)[] = [];

		// Build dynamic UPDATE query based on provided parameters
		if (chatIds !== undefined) {
			updates.push('chat_ids = ?');
			bindings.push(JSON.stringify(chatIds));
		}

		if (botToken !== undefined) {
			updates.push('bot_token = ?');
			bindings.push(botToken);
		}

		// Always update the updated_at timestamp
		updates.push('updated_at = ?');
		bindings.push(timestamp);

		// If no updates provided, return error
		if (updates.length === 1) {
			// Only updated_at was added
			return {
				success: false,
				error: 'No update parameters provided. Specify chatIds and/or botToken.',
			};
		}

		// Add id to bindings for WHERE clause
		bindings.push(id);

		const query = `UPDATE profiles SET ${updates.join(', ')} WHERE id = ?`;
		const result = await db.prepare(query).bind(...bindings).run();

		if (!result.success) {
			return {
				success: false,
				error: 'Failed to update profile',
				details: result.error || 'Unknown database error',
			};
		}

		// Fetch and return updated profile
		return await getProfile(db, id);
	} catch (error) {
		const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
		return {
			success: false,
			error: 'Failed to update profile',
			details: errorMessage,
		};
	}
}

/**
 * Deletes a profile from the database
 *
 * Permanently removes a profile with the given ID from the database.
 * This operation cannot be undone.
 *
 * @param db - D1 Database instance
 * @param id - Profile ID to delete
 * @returns ApiResult with void data on success or error
 *
 * @example
 * const result = await deleteProfile(env.DB, "my-profile");
 * if (result.success) {
 *   console.log("Profile deleted successfully");
 * }
 */
export async function deleteProfile(db: D1Database, id: string): Promise<ApiResult<void>> {
	try {
		// Check if profile exists first
		const existingResult = await getProfile(db, id);
		if (!existingResult.success) {
			return {
				success: false,
				error: `Profile not found: ${id}`,
			};
		}

		const result = await db.prepare('DELETE FROM profiles WHERE id = ?').bind(id).run();

		if (!result.success) {
			return {
				success: false,
				error: 'Failed to delete profile',
				details: result.error || 'Unknown database error',
			};
		}

		return {
			success: true,
			data: undefined,
		};
	} catch (error) {
		const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
		return {
			success: false,
			error: 'Failed to delete profile',
			details: errorMessage,
		};
	}
}
