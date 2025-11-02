/**
 * Response Utilities for Telegram Worker
 *
 * This module provides helper functions for creating standardized HTTP responses
 * with proper headers and consistent formatting.
 */

import type { ApiError } from '../types';

/**
 * Creates a 401 Unauthorized response
 *
 * Returns a generic unauthorized error with CORS headers to prevent
 * information leakage about why authentication failed. This response
 * is used for all authentication failures:
 * - Missing Authorization header
 * - Malformed Bearer token format
 * - Invalid token value
 *
 * @returns Response with 401 status and generic error message
 *
 * @example
 * if (!authenticateRequest(request, env)) {
 *   return unauthorizedResponse();
 * }
 */
export function unauthorizedResponse(): Response {
	const error: ApiError = {
		success: false,
		error: 'Unauthorized',
	};

	return new Response(JSON.stringify(error), {
		status: 401,
		headers: {
			'Content-Type': 'application/json',
			'Access-Control-Allow-Origin': '*',
			'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
			'Access-Control-Allow-Headers': 'Content-Type, Authorization',
		},
	});
}
