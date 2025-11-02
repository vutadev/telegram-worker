/**
 * Telegram Worker - Entry Point
 *
 * Main Cloudflare Worker entry point that routes incoming HTTP requests to appropriate handlers.
 *
 * Routes:
 * - POST /send-message         -> Send Telegram message(s)
 * - POST /profiles             -> Create new profile
 * - GET /profiles/:id          -> Get specific profile
 * - GET /profiles              -> List all profiles (with pagination)
 * - PUT /profiles/:id          -> Update profile
 * - DELETE /profiles/:id       -> Delete profile
 *
 * Features:
 * - URL routing with path parameter extraction
 * - HTTP method routing (GET, POST, PUT, DELETE)
 * - CORS headers for browser access
 * - Global error handling
 * - Request logging (without sensitive data)
 * - Proper 404 and 405 responses
 */

import type { Env, ApiError } from './types';
import { handleSendMessage } from './handlers/message';
import {
	handleCreateProfile,
	handleGetProfile,
	handleListProfiles,
	handleUpdateProfile,
	handleDeleteProfile,
} from './handlers/profile';
import { authenticateRequest } from './middleware/auth';
import { unauthorizedResponse } from './utils/response';

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Adds CORS headers to a Response object
 *
 * @param response - Response object to add headers to
 * @returns Response with CORS headers
 */
function addCorsHeaders(response: Response): Response {
	const headers = new Headers(response.headers);
	headers.set('Access-Control-Allow-Origin', '*');
	headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
	headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
	headers.set('Access-Control-Max-Age', '86400'); // 24 hours

	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers,
	});
}

/**
 * Creates a JSON error response
 *
 * @param error - Error message
 * @param status - HTTP status code
 * @returns JSON response with error
 */
function errorResponse(error: string, status: number): Response {
	const apiError: ApiError = {
		success: false,
		error,
	};
	return new Response(JSON.stringify(apiError), {
		status,
		headers: {
			'Content-Type': 'application/json',
		},
	});
}

/**
 * Parses URL path and extracts route information
 *
 * @param url - Request URL
 * @returns Object with path segments
 */
function parseRoute(url: URL): { segments: string[]; path: string } {
	const path = url.pathname;
	const segments = path.split('/').filter((segment) => segment.length > 0);
	return { segments, path };
}

/**
 * Logs request information (without sensitive data)
 *
 * IMPORTANT: Does not log query parameters or headers to avoid leaking tokens
 *
 * @param method - HTTP method
 * @param path - Request path
 */
function logRequest(method: string, path: string): void {
	console.log(`[${new Date().toISOString()}] ${method} ${path}`);
}

// ============================================================================
// Task 9.2: Implement request router for /send-message and /profiles routes
// Task 9.3: Add HTTP method routing (GET, POST, PUT, DELETE)
// ============================================================================

/**
 * Routes incoming requests to appropriate handlers
 *
 * @param request - Incoming HTTP request
 * @param env - Cloudflare Worker environment
 * @returns HTTP Response
 */
async function routeRequest(request: Request, env: Env): Promise<Response> {
	const url = new URL(request.url);
	const { segments, path } = parseRoute(url);
	const method = request.method;

	// Task 9.6: Add request logging (without sensitive data)
	logRequest(method, path);

	// ========================================================================
	// Route: POST /send-message
	// ========================================================================
	if (segments.length === 1 && segments[0] === 'send-message') {
		if (method === 'POST') {
			return await handleSendMessage(request, env);
		}
		// Method not allowed
		return errorResponse(`Method ${method} not allowed for /send-message. Use POST.`, 405);
	}

	// ========================================================================
	// Route: /profiles and /profiles/:id
	// ========================================================================
	if (segments.length >= 1 && segments[0] === 'profiles') {
		// POST /profiles - Create new profile
		if (segments.length === 1 && method === 'POST') {
			return await handleCreateProfile(request, env);
		}

		// GET /profiles - List all profiles
		if (segments.length === 1 && method === 'GET') {
			return await handleListProfiles(request, env);
		}

		// Routes with profile ID: /profiles/:id
		if (segments.length === 2) {
			const profileId = segments[1];

			// GET /profiles/:id - Get specific profile
			if (method === 'GET') {
				return await handleGetProfile(request, env, profileId);
			}

			// PUT /profiles/:id - Update profile
			if (method === 'PUT') {
				return await handleUpdateProfile(request, env, profileId);
			}

			// DELETE /profiles/:id - Delete profile
			if (method === 'DELETE') {
				return await handleDeleteProfile(request, env, profileId);
			}

			// Method not allowed for /profiles/:id
			return errorResponse(`Method ${method} not allowed for /profiles/:id. Use GET, PUT, or DELETE.`, 405);
		}

		// Invalid /profiles path (too many segments)
		return errorResponse('Invalid route. Use /profiles or /profiles/:id', 404);
	}

	// ========================================================================
	// Task 9.5: Return 404 for unmatched routes
	// ========================================================================
	return errorResponse(`Route not found: ${method} ${path}`, 404);
}

// ============================================================================
// Task 9.1: Create src/index.ts as Cloudflare Worker entry point
// ============================================================================

/**
 * Main Cloudflare Worker entry point
 *
 * Handles all incoming HTTP requests, routes them to appropriate handlers,
 * adds CORS headers, and provides global error handling.
 *
 * @param request - Incoming HTTP request
 * @param env - Worker environment bindings (DB, etc.)
 * @param ctx - Execution context
 * @returns HTTP Response
 */
export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		try {
			// ================================================================
			// Handle OPTIONS requests (CORS preflight) - Skip authentication
			// ================================================================
			if (request.method === 'OPTIONS') {
				return new Response(null, {
					status: 204,
					headers: {
						'Access-Control-Allow-Origin': '*',
						'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
						'Access-Control-Allow-Headers': 'Content-Type, Authorization',
						'Access-Control-Max-Age': '86400',
					},
				});
			}

			// ================================================================
			// Authenticate request - All non-OPTIONS requests require valid token
			// ================================================================
			if (!authenticateRequest(request, env)) {
				return unauthorizedResponse();
			}

			// ================================================================
			// Task 9.5: Implement global error handling
			// ================================================================

			// Route the request
			const response = await routeRequest(request, env);

			// Task 9.4: Add CORS headers if needed for browser access
			return addCorsHeaders(response);
		} catch (error) {
			// ================================================================
			// Catch any unexpected errors and return 500
			// ================================================================
			console.error('[ERROR] Unexpected error in worker:', error);

			const errorMsg = error instanceof Error ? error.message : 'An unexpected error occurred';
			const response = errorResponse(`Internal server error: ${errorMsg}`, 500);

			return addCorsHeaders(response);
		}
	},
};
