/**
 * Profile Management Handler
 *
 * This module handles CRUD operations for managing Telegram bot profiles.
 * Profiles store reusable combinations of chat IDs and bot tokens for
 * simplified message sending.
 *
 * Endpoints:
 * - POST /profiles - Create a new profile
 * - GET /profiles/:id - Retrieve a specific profile
 * - GET /profiles - List all profiles with pagination
 * - PUT /profiles/:id - Update an existing profile
 * - DELETE /profiles/:id - Delete a profile
 *
 * Security:
 * - Bot tokens are NEVER included in response bodies
 * - All inputs are validated before database operations
 * - Profile IDs must follow strict naming conventions
 */

import type { Env, ProfileRequest, Profile, ApiError } from '../types';
import { validateProfileId, validateChatIds, validateBotToken } from '../utils/validation';
import { createProfile, getProfile, listProfiles, updateProfile, deleteProfile } from '../services/database';

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Parses and validates the request body for profile operations
 *
 * @param request - Incoming HTTP request
 * @returns Parsed request body or null if invalid
 */
async function parseProfileRequest(request: Request): Promise<Partial<ProfileRequest> | null> {
	try {
		const body = await request.json();
		return body as Partial<ProfileRequest>;
	} catch (error) {
		return null;
	}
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
// Task 8.2: Implement POST /profiles endpoint (create)
// ============================================================================

/**
 * Handles POST /profiles requests to create a new profile
 *
 * Request Body:
 * {
 *   "id": "profile-name",
 *   "chatIds": ["123456789", "-987654321"],
 *   "botToken": "123456:ABC-DEF..."
 * }
 *
 * Response Codes:
 * - 201: Profile created successfully
 * - 400: Validation errors or missing required fields
 * - 500: Database error
 *
 * @param request - Incoming HTTP request
 * @param env - Cloudflare Worker environment with DB binding
 * @returns HTTP Response with created profile (without bot_token)
 *
 * @example
 * POST /profiles
 * {
 *   "id": "production-bot",
 *   "chatIds": ["123456789"],
 *   "botToken": "123456:ABCdefGHIjklMNOpqrsTUVwxyz123456789"
 * }
 */
export async function handleCreateProfile(request: Request, env: Env): Promise<Response> {
	// ========================================================================
	// Task 8.8: Add validation for all input parameters
	// ========================================================================

	// Parse request body
	const body = await parseProfileRequest(request);
	if (!body) {
		const error: ApiError = {
			success: false,
			error: 'Invalid JSON in request body',
		};
		return jsonResponse(error, 400);
	}

	// Validate required fields
	if (!body.id) {
		const error: ApiError = {
			success: false,
			error: 'Missing required field: id',
		};
		return jsonResponse(error, 400);
	}

	if (!body.chatIds) {
		const error: ApiError = {
			success: false,
			error: 'Missing required field: chatIds',
		};
		return jsonResponse(error, 400);
	}

	if (!body.botToken) {
		const error: ApiError = {
			success: false,
			error: 'Missing required field: botToken',
		};
		return jsonResponse(error, 400);
	}

	// Validate profile ID
	const profileIdValidation = validateProfileId(body.id);
	if (!profileIdValidation.valid) {
		const error: ApiError = {
			success: false,
			error: profileIdValidation.error || 'Invalid profile ID',
		};
		return jsonResponse(error, 400);
	}

	// Validate chat IDs
	const chatIdsValidation = validateChatIds(body.chatIds);
	if (!chatIdsValidation.valid) {
		const error: ApiError = {
			success: false,
			error: chatIdsValidation.error || 'Invalid chat ID(s)',
		};
		return jsonResponse(error, 400);
	}

	// Validate bot token
	const botTokenValidation = validateBotToken(body.botToken);
	if (!botTokenValidation.valid) {
		const error: ApiError = {
			success: false,
			error: botTokenValidation.error || 'Invalid bot token',
		};
		return jsonResponse(error, 400);
	}

	// Create profile in database
	const result = await createProfile(env.DB, body.id, body.chatIds, body.botToken);

	if (!result.success) {
		// Check if it's a duplicate key error
		if (result.details && typeof result.details === 'string' && result.details.includes('UNIQUE constraint failed')) {
			const error: ApiError = {
				success: false,
				error: `Profile already exists: ${body.id}`,
			};
			return jsonResponse(error, 400);
		}

		// Other database errors
		return jsonResponse(result, 500);
	}

	// ========================================================================
	// Task 8.7: Ensure bot tokens are excluded from all response bodies
	// ========================================================================

	// Return created profile (bot_token already excluded by database service)
	return jsonResponse({ success: true, data: result.data }, 201);
}

// ============================================================================
// Task 8.3: Implement GET /profiles/:id endpoint (retrieve)
// ============================================================================

/**
 * Handles GET /profiles/:id requests to retrieve a specific profile
 *
 * Response Codes:
 * - 200: Profile retrieved successfully
 * - 400: Invalid profile ID format
 * - 404: Profile not found
 * - 500: Database error
 *
 * @param request - Incoming HTTP request
 * @param env - Cloudflare Worker environment with DB binding
 * @param profileId - Profile ID from URL parameter
 * @returns HTTP Response with profile data (without bot_token)
 *
 * @example
 * GET /profiles/production-bot
 * Response: {
 *   "success": true,
 *   "data": {
 *     "id": "production-bot",
 *     "chat_ids": "[\"123456789\"]",
 *     "created_at": 1699999999999,
 *     "updated_at": 1699999999999
 *   }
 * }
 */
export async function handleGetProfile(request: Request, env: Env, profileId: string): Promise<Response> {
	// ========================================================================
	// Task 8.8: Add validation for all input parameters
	// ========================================================================

	// Validate profile ID
	const profileIdValidation = validateProfileId(profileId);
	if (!profileIdValidation.valid) {
		const error: ApiError = {
			success: false,
			error: profileIdValidation.error || 'Invalid profile ID',
		};
		return jsonResponse(error, 400);
	}

	// Retrieve profile from database
	const result = await getProfile(env.DB, profileId);

	if (!result.success) {
		// Profile not found
		return jsonResponse(result, 404);
	}

	// ========================================================================
	// Task 8.7: Ensure bot tokens are excluded from all response bodies
	// ========================================================================

	// Return profile (bot_token already excluded by database service)
	return jsonResponse({ success: true, data: result.data }, 200);
}

// ============================================================================
// Task 8.4: Implement GET /profiles endpoint (list with pagination)
// ============================================================================

/**
 * Handles GET /profiles requests to list all profiles with pagination
 *
 * Query Parameters:
 * - limit: Maximum number of profiles to return (default: 50, max: 1000)
 * - offset: Number of profiles to skip (default: 0)
 *
 * Response Codes:
 * - 200: Profiles listed successfully
 * - 400: Invalid pagination parameters
 * - 500: Database error
 *
 * @param request - Incoming HTTP request
 * @param env - Cloudflare Worker environment with DB binding
 * @returns HTTP Response with array of profiles (without bot_token)
 *
 * @example
 * GET /profiles?limit=10&offset=0
 * Response: {
 *   "success": true,
 *   "data": [
 *     {
 *       "id": "profile-1",
 *       "chat_ids": "[\"123\"]",
 *       "created_at": 1699999999999,
 *       "updated_at": 1699999999999
 *     },
 *     ...
 *   ]
 * }
 */
export async function handleListProfiles(request: Request, env: Env): Promise<Response> {
	// ========================================================================
	// Task 8.8: Add validation for all input parameters
	// ========================================================================

	// Parse query parameters
	const url = new URL(request.url);
	const limitParam = url.searchParams.get('limit');
	const offsetParam = url.searchParams.get('offset');

	let limit = 50; // Default limit
	let offset = 0; // Default offset

	// Validate and parse limit
	if (limitParam !== null) {
		const parsedLimit = parseInt(limitParam, 10);
		if (isNaN(parsedLimit) || parsedLimit < 1) {
			const error: ApiError = {
				success: false,
				error: 'Invalid limit parameter. Must be a positive integer.',
			};
			return jsonResponse(error, 400);
		}
		limit = parsedLimit;
	}

	// Validate and parse offset
	if (offsetParam !== null) {
		const parsedOffset = parseInt(offsetParam, 10);
		if (isNaN(parsedOffset) || parsedOffset < 0) {
			const error: ApiError = {
				success: false,
				error: 'Invalid offset parameter. Must be a non-negative integer.',
			};
			return jsonResponse(error, 400);
		}
		offset = parsedOffset;
	}

	// List profiles from database
	const result = await listProfiles(env.DB, limit, offset);

	if (!result.success) {
		// Database error
		return jsonResponse(result, 500);
	}

	// ========================================================================
	// Task 8.7: Ensure bot tokens are excluded from all response bodies
	// ========================================================================

	// Return profiles (bot_token already excluded by database service)
	return jsonResponse({ success: true, data: result.data }, 200);
}

// ============================================================================
// Task 8.5: Implement PUT /profiles/:id endpoint (update)
// ============================================================================

/**
 * Handles PUT /profiles/:id requests to update an existing profile
 *
 * Request Body (all fields optional, but at least one required):
 * {
 *   "chatIds": ["123456789", "-987654321"],
 *   "botToken": "123456:ABC-DEF..."
 * }
 *
 * Response Codes:
 * - 200: Profile updated successfully
 * - 400: Validation errors or no fields provided
 * - 404: Profile not found
 * - 500: Database error
 *
 * @param request - Incoming HTTP request
 * @param env - Cloudflare Worker environment with DB binding
 * @param profileId - Profile ID from URL parameter
 * @returns HTTP Response with updated profile (without bot_token)
 *
 * @example
 * PUT /profiles/production-bot
 * {
 *   "chatIds": ["111111111", "222222222"]
 * }
 */
export async function handleUpdateProfile(request: Request, env: Env, profileId: string): Promise<Response> {
	// ========================================================================
	// Task 8.8: Add validation for all input parameters
	// ========================================================================

	// Validate profile ID
	const profileIdValidation = validateProfileId(profileId);
	if (!profileIdValidation.valid) {
		const error: ApiError = {
			success: false,
			error: profileIdValidation.error || 'Invalid profile ID',
		};
		return jsonResponse(error, 400);
	}

	// Parse request body
	const body = await parseProfileRequest(request);
	if (!body) {
		const error: ApiError = {
			success: false,
			error: 'Invalid JSON in request body',
		};
		return jsonResponse(error, 400);
	}

	// Check that at least one field is provided
	if (!body.chatIds && !body.botToken) {
		const error: ApiError = {
			success: false,
			error: 'At least one field must be provided: chatIds or botToken',
		};
		return jsonResponse(error, 400);
	}

	// Validate chat IDs if provided
	if (body.chatIds) {
		const chatIdsValidation = validateChatIds(body.chatIds);
		if (!chatIdsValidation.valid) {
			const error: ApiError = {
				success: false,
				error: chatIdsValidation.error || 'Invalid chat ID(s)',
			};
			return jsonResponse(error, 400);
		}
	}

	// Validate bot token if provided
	if (body.botToken) {
		const botTokenValidation = validateBotToken(body.botToken);
		if (!botTokenValidation.valid) {
			const error: ApiError = {
				success: false,
				error: botTokenValidation.error || 'Invalid bot token',
			};
			return jsonResponse(error, 400);
		}
	}

	// Update profile in database
	const result = await updateProfile(env.DB, profileId, body.chatIds, body.botToken);

	if (!result.success) {
		// Check if profile was not found
		if (result.error?.includes('not found')) {
			return jsonResponse(result, 404);
		}

		// Other database errors
		return jsonResponse(result, 500);
	}

	// ========================================================================
	// Task 8.7: Ensure bot tokens are excluded from all response bodies
	// ========================================================================

	// Return updated profile (bot_token already excluded by database service)
	return jsonResponse({ success: true, data: result.data }, 200);
}

// ============================================================================
// Task 8.6: Implement DELETE /profiles/:id endpoint (delete)
// ============================================================================

/**
 * Handles DELETE /profiles/:id requests to delete a profile
 *
 * Response Codes:
 * - 200: Profile deleted successfully
 * - 400: Invalid profile ID format
 * - 404: Profile not found
 * - 500: Database error
 *
 * @param request - Incoming HTTP request
 * @param env - Cloudflare Worker environment with DB binding
 * @param profileId - Profile ID from URL parameter
 * @returns HTTP Response confirming deletion
 *
 * @example
 * DELETE /profiles/production-bot
 * Response: {
 *   "success": true,
 *   "data": {
 *     "message": "Profile deleted successfully"
 *   }
 * }
 */
export async function handleDeleteProfile(request: Request, env: Env, profileId: string): Promise<Response> {
	// ========================================================================
	// Task 8.8: Add validation for all input parameters
	// ========================================================================

	// Validate profile ID
	const profileIdValidation = validateProfileId(profileId);
	if (!profileIdValidation.valid) {
		const error: ApiError = {
			success: false,
			error: profileIdValidation.error || 'Invalid profile ID',
		};
		return jsonResponse(error, 400);
	}

	// Delete profile from database
	const result = await deleteProfile(env.DB, profileId);

	if (!result.success) {
		// Check if profile was not found
		if (result.error?.includes('not found')) {
			return jsonResponse(result, 404);
		}

		// Other database errors
		return jsonResponse(result, 500);
	}

	// Return success message
	return jsonResponse(
		{
			success: true,
			data: {
				message: 'Profile deleted successfully',
			},
		},
		200
	);
}
