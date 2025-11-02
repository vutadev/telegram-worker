/**
 * Manual Test Script for Validation Utilities
 *
 * This script can be run directly to verify all validation functions work correctly.
 * Run with: npx tsx src/utils/validation.manual-test.ts
 */

import {
	validateBotToken,
	validateChatId,
	validateChatIds,
	validateProfileId,
	validateMessageContent,
} from './validation';
import type { MessageContent } from '../types';

// Test result tracking
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

// Helper function to run tests
function test(description: string, testFn: () => void): void {
	totalTests++;
	try {
		testFn();
		passedTests++;
		console.log(`✓ ${description}`);
	} catch (error) {
		failedTests++;
		console.error(`✗ ${description}`);
		console.error(`  Error: ${error instanceof Error ? error.message : String(error)}`);
	}
}

// Helper function for assertions
function assert(condition: boolean, message: string): void {
	if (!condition) {
		throw new Error(message);
	}
}

console.log('\n=== Testing validateBotToken ===\n');

test('should validate correct bot token format', () => {
	// Each token part must be exactly 35 characters
	const validTokens = [
		'123456789:ABCdefGHIjklMNOpqrsTUVwxyz123456789', // 35 chars
		'1:ABCDEFGHIJKLMNOPQRSTUVWXYZ123456789', // 35 chars
		'9999999999:aBc-DeF_123456789012345678901234567', // 35 chars
	];

	for (const token of validTokens) {
		const result = validateBotToken(token);
		assert(result.valid === true, `Expected valid for token: ${token}`);
		assert(result.error === undefined, `Expected no error for token: ${token}`);
	}
});

test('should reject empty token', () => {
	const result = validateBotToken('');
	assert(result.valid === false, 'Expected invalid for empty token');
	assert(result.error === 'Bot token is required', 'Expected specific error message');
});

test('should reject invalid token formats', () => {
	const invalidTokens = [
		'123456789', // Missing colon and token part
		'123456789:', // Missing token part
		':ABCdefGHIjklMNOpqrsTUVwxyz12345', // Missing bot ID
		'abc:ABCdefGHIjklMNOpqrsTUVwxyz12345', // Non-numeric bot ID
		'123456789:SHORT', // Token part too short
	];

	for (const token of invalidTokens) {
		const result = validateBotToken(token);
		assert(result.valid === false, `Expected invalid for token: ${token}`);
		assert(result.error !== undefined, `Expected error message for token: ${token}`);
	}
});

console.log('\n=== Testing validateChatId ===\n');

test('should validate positive chat IDs', () => {
	const validChatIds = ['1', '123456789', '9999999999'];

	for (const chatId of validChatIds) {
		const result = validateChatId(chatId);
		assert(result.valid === true, `Expected valid for chat ID: ${chatId}`);
		assert(result.error === undefined, `Expected no error for chat ID: ${chatId}`);
	}
});

test('should validate negative chat IDs', () => {
	const validChatIds = ['-1', '-123456789', '-9999999999'];

	for (const chatId of validChatIds) {
		const result = validateChatId(chatId);
		assert(result.valid === true, `Expected valid for chat ID: ${chatId}`);
		assert(result.error === undefined, `Expected no error for chat ID: ${chatId}`);
	}
});

test('should reject empty chat ID', () => {
	const result = validateChatId('');
	assert(result.valid === false, 'Expected invalid for empty chat ID');
	assert(result.error === 'Chat ID is required', 'Expected specific error message');
});

test('should reject non-numeric chat IDs', () => {
	const invalidChatIds = ['abc', '123abc', 'abc123', '12.34'];

	for (const chatId of invalidChatIds) {
		const result = validateChatId(chatId);
		assert(result.valid === false, `Expected invalid for chat ID: ${chatId}`);
		assert(result.error !== undefined, `Expected error message for chat ID: ${chatId}`);
	}
});

console.log('\n=== Testing validateChatIds ===\n');

test('should validate array of valid chat IDs', () => {
	const validArrays = [
		['123456789'],
		['123456789', '-987654321'],
		['1', '2', '3', '-1', '-2', '-3'],
	];

	for (const chatIds of validArrays) {
		const result = validateChatIds(chatIds);
		assert(result.valid === true, `Expected valid for chat IDs: ${JSON.stringify(chatIds)}`);
		assert(result.error === undefined, `Expected no error for chat IDs: ${JSON.stringify(chatIds)}`);
	}
});

test('should reject empty array', () => {
	const result = validateChatIds([]);
	assert(result.valid === false, 'Expected invalid for empty array');
	assert(result.error === 'Chat IDs array must contain at least one chat ID', 'Expected specific error message');
});

test('should reject array with invalid chat ID', () => {
	const result = validateChatIds(['123456789', 'invalid']);
	assert(result.valid === false, 'Expected invalid for array with invalid chat ID');
	assert(result.error !== undefined && result.error.includes('index 1'), 'Expected error with correct index');
});

console.log('\n=== Testing validateProfileId ===\n');

test('should validate correct profile IDs', () => {
	const validProfileIds = [
		'default',
		'my-profile',
		'profile_123',
		'prod-bot-1',
		'a',
		'ABC123xyz',
	];

	for (const profileId of validProfileIds) {
		const result = validateProfileId(profileId);
		assert(result.valid === true, `Expected valid for profile ID: ${profileId}`);
		assert(result.error === undefined, `Expected no error for profile ID: ${profileId}`);
	}
});

test('should reject empty profile ID', () => {
	const result = validateProfileId('');
	assert(result.valid === false, 'Expected invalid for empty profile ID');
	assert(result.error === 'Profile ID is required', 'Expected specific error message');
});

test('should reject profile IDs starting with non-alphanumeric', () => {
	const invalidProfileIds = ['-profile', '_profile'];

	for (const profileId of invalidProfileIds) {
		const result = validateProfileId(profileId);
		assert(result.valid === false, `Expected invalid for profile ID: ${profileId}`);
		assert(result.error !== undefined, `Expected error message for profile ID: ${profileId}`);
	}
});

test('should reject profile IDs with invalid characters', () => {
	const invalidProfileIds = ['profile@123', 'my profile', 'test!profile'];

	for (const profileId of invalidProfileIds) {
		const result = validateProfileId(profileId);
		assert(result.valid === false, `Expected invalid for profile ID: ${profileId}`);
		assert(result.error !== undefined, `Expected error message for profile ID: ${profileId}`);
	}
});

test('should reject profile IDs longer than 64 characters', () => {
	const tooLong = 'a'.repeat(65);
	const result = validateProfileId(tooLong);
	assert(result.valid === false, 'Expected invalid for profile ID longer than 64 chars');
	assert(result.error !== undefined, 'Expected error message');
});

console.log('\n=== Testing validateMessageContent ===\n');

test('should validate simple string content', () => {
	const validMessages = ['Hello, world!', 'Test message', 'A'];

	for (const content of validMessages) {
		const result = validateMessageContent(content);
		assert(result.valid === true, `Expected valid for message: ${content}`);
		assert(result.error === undefined, `Expected no error for message: ${content}`);
	}
});

test('should validate MessageContent object with text only', () => {
	const content: MessageContent = {
		text: 'Hello, world!',
	};
	const result = validateMessageContent(content);
	assert(result.valid === true, 'Expected valid for MessageContent object');
	assert(result.error === undefined, 'Expected no error');
});

test('should validate MessageContent object with all valid fields', () => {
	const content: MessageContent = {
		text: 'Hello, world!',
		parse_mode: 'HTML',
		disable_web_page_preview: true,
		disable_notification: false,
	};
	const result = validateMessageContent(content);
	assert(result.valid === true, 'Expected valid for complete MessageContent object');
	assert(result.error === undefined, 'Expected no error');
});

test('should validate all parse_mode options', () => {
	const parseModes: Array<'HTML' | 'Markdown' | 'MarkdownV2'> = ['HTML', 'Markdown', 'MarkdownV2'];

	for (const mode of parseModes) {
		const content: MessageContent = {
			text: 'Test message',
			parse_mode: mode,
		};
		const result = validateMessageContent(content);
		assert(result.valid === true, `Expected valid for parse_mode: ${mode}`);
		assert(result.error === undefined, `Expected no error for parse_mode: ${mode}`);
	}
});

test('should reject empty string content', () => {
	const result = validateMessageContent('');
	assert(result.valid === false, 'Expected invalid for empty string');
	assert(result.error === 'Message content is required', 'Expected specific error message');
});

test('should reject whitespace-only content', () => {
	const result = validateMessageContent('   \n\t  ');
	assert(result.valid === false, 'Expected invalid for whitespace-only content');
	assert(result.error === 'Message text cannot be empty', 'Expected specific error message');
});

test('should reject MessageContent object without text property', () => {
	const content = {
		parse_mode: 'HTML',
	} as any;
	const result = validateMessageContent(content);
	assert(result.valid === false, 'Expected invalid for MessageContent without text');
	assert(result.error === 'Message content object must have a "text" property', 'Expected specific error message');
});

test('should reject invalid parse_mode', () => {
	const content = {
		text: 'Hello',
		parse_mode: 'Invalid',
	} as any;
	const result = validateMessageContent(content);
	assert(result.valid === false, 'Expected invalid for invalid parse_mode');
	assert(result.error !== undefined && result.error.includes('Invalid parse_mode'), 'Expected parse_mode error');
});

test('should reject message exceeding 4096 characters', () => {
	const longMessage = 'a'.repeat(4097);
	const result = validateMessageContent(longMessage);
	assert(result.valid === false, 'Expected invalid for message exceeding 4096 chars');
	assert(result.error !== undefined && result.error.includes('exceeds maximum length'), 'Expected length error');
});

test('should accept message with exactly 4096 characters', () => {
	const maxMessage = 'a'.repeat(4096);
	const result = validateMessageContent(maxMessage);
	assert(result.valid === true, 'Expected valid for message with exactly 4096 chars');
	assert(result.error === undefined, 'Expected no error');
});

// Print summary
console.log('\n=== Test Summary ===\n');
console.log(`Total tests: ${totalTests}`);
console.log(`Passed: ${passedTests}`);
console.log(`Failed: ${failedTests}`);
console.log(`Success rate: ${((passedTests / totalTests) * 100).toFixed(2)}%\n`);

if (failedTests > 0) {
	process.exit(1);
}
