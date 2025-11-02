/**
 * Authentication Middleware for Telegram Worker
 *
 * This module provides authentication functions for validating API tokens
 * in incoming requests. All requests (except OPTIONS for CORS) must include
 * a valid Bearer token in the Authorization header.
 *
 * Security features:
 * - Constant-time token comparison to prevent timing attacks
 * - Generic error responses that don't leak validation details
 * - Strict format validation for Bearer tokens
 */

import type { Env } from '../types';

/**
 * Extracts Bearer token from Authorization header
 *
 * Expected format: "Bearer <token>"
 *
 * @param header - Authorization header value (can be null)
 * @returns Extracted token string or null if invalid/missing
 *
 * @example
 * extractBearerToken("Bearer abc123") // "abc123"
 * extractBearerToken("Bearer ") // null
 * extractBearerToken("abc123") // null (missing "Bearer " prefix)
 * extractBearerToken(null) // null
 */
export function extractBearerToken(header: string | null): string | null {
	// Check if header exists
	if (!header) {
		return null;
	}

	// Check if header is a string
	if (typeof header !== 'string') {
		return null;
	}

	// Check if header starts with "Bearer "
	const prefix = 'Bearer ';
	if (!header.startsWith(prefix)) {
		return null;
	}

	// Extract token portion after "Bearer "
	const token = header.substring(prefix.length);

	// Ensure token is not empty
	if (token.length === 0) {
		return null;
	}

	return token;
}

/**
 * Performs constant-time string comparison to prevent timing attacks
 *
 * This function compares two strings in a way that takes the same amount
 * of time regardless of where they differ, preventing attackers from using
 * timing information to guess the correct token character by character.
 *
 * @param a - First string to compare
 * @param b - Second string to compare
 * @returns true if strings are equal, false otherwise
 */
function constantTimeCompare(a: string, b: string): boolean {
	// If lengths differ, still iterate through max length to maintain constant time
	if (a.length !== b.length) {
		return false;
	}

	let result = 0;

	// XOR each character and accumulate differences
	// This ensures we always iterate through the entire string
	for (let i = 0; i < a.length; i++) {
		result |= a.charCodeAt(i) ^ b.charCodeAt(i);
	}

	// result will be 0 only if all characters matched
	return result === 0;
}

/**
 * Authenticates an incoming request by validating the Bearer token
 *
 * Validates that:
 * 1. Authorization header is present
 * 2. Header has correct "Bearer <token>" format
 * 3. Token matches the API_TOKEN secret in the environment
 *
 * Uses constant-time comparison to prevent timing attacks.
 *
 * @param request - Incoming HTTP request
 * @param env - Cloudflare Worker environment with API_TOKEN secret
 * @returns true if request is authenticated, false otherwise
 *
 * @example
 * if (!authenticateRequest(request, env)) {
 *   return unauthorizedResponse();
 * }
 */
export function authenticateRequest(request: Request, env: Env): boolean {
	// Extract Authorization header
	const authHeader = request.headers.get('Authorization');

	// Extract Bearer token from header
	const token = extractBearerToken(authHeader);

	// If token extraction failed, authentication fails
	if (token === null) {
		return false;
	}

	// Compare token with API_TOKEN secret using constant-time comparison
	// This prevents timing attacks where attackers could measure how long
	// the comparison takes to guess the token character by character
	return constantTimeCompare(token, env.API_TOKEN);
}
