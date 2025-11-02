# profile-management Specification

## Purpose
TBD - created by archiving change add-telegram-forwarding. Update Purpose after archive.
## Requirements
### Requirement: Create Profile
The system SHALL allow creating profiles that store chat ID and bot token combinations for reuse.

#### Scenario: Create profile successfully
- **WHEN** a POST request is sent to `/profiles` with `id`, `chatIds`, and `botToken`
- **THEN** the system stores the profile in D1 database
- **AND** returns HTTP 201 with the created profile (excluding bot token in response)

#### Scenario: Create profile with duplicate ID
- **WHEN** a POST request attempts to create a profile with an existing ID
- **THEN** the system returns HTTP 409 (Conflict) with error message

#### Scenario: Create profile with invalid ID format
- **WHEN** a POST request includes non-alphanumeric characters (except hyphens/underscores) in profile ID
- **THEN** the system returns HTTP 400 with validation error

### Requirement: Retrieve Profile
The system SHALL allow retrieving stored profiles by ID.

#### Scenario: Get existing profile
- **WHEN** a GET request is sent to `/profiles/{id}` for an existing profile
- **THEN** the system returns HTTP 200 with profile data
- **AND** includes `id`, `chatIds`, but excludes `botToken` for security

#### Scenario: Get non-existent profile
- **WHEN** a GET request is sent for a profile that doesn't exist
- **THEN** the system returns HTTP 404 with error message

### Requirement: List Profiles
The system SHALL provide an endpoint to list all stored profiles with pagination support.

#### Scenario: List all profiles
- **WHEN** a GET request is sent to `/profiles`
- **THEN** the system returns HTTP 200 with an array of profiles
- **AND** excludes bot tokens from all profile objects

#### Scenario: List profiles with pagination
- **WHEN** a GET request is sent with `limit` and `offset` query parameters
- **THEN** the system returns the specified number of profiles starting from the offset
- **AND** includes pagination metadata (total count, offset, limit)

#### Scenario: List profiles when none exist
- **WHEN** a GET request is sent to `/profiles` and no profiles exist
- **THEN** the system returns HTTP 200 with an empty array

### Requirement: Update Profile
The system SHALL allow updating existing profiles' chat IDs and bot tokens.

#### Scenario: Update profile successfully
- **WHEN** a PUT request is sent to `/profiles/{id}` with new `chatIds` or `botToken`
- **THEN** the system updates the profile in D1
- **AND** updates the `updated_at` timestamp
- **AND** returns HTTP 200 with updated profile (excluding bot token)

#### Scenario: Update non-existent profile
- **WHEN** a PUT request is sent for a profile that doesn't exist
- **THEN** the system returns HTTP 404 with error message

#### Scenario: Partial update
- **WHEN** a PUT request includes only `chatIds` or only `botToken`
- **THEN** the system updates only the provided fields
- **AND** preserves other fields unchanged

### Requirement: Delete Profile
The system SHALL allow deleting profiles from storage.

#### Scenario: Delete existing profile
- **WHEN** a DELETE request is sent to `/profiles/{id}` for an existing profile
- **THEN** the system removes the profile from D1 database
- **AND** returns HTTP 204 (No Content)

#### Scenario: Delete non-existent profile
- **WHEN** a DELETE request is sent for a profile that doesn't exist
- **THEN** the system returns HTTP 404 with error message

### Requirement: Profile Data Validation
The system SHALL validate profile data before storing in D1 database.

#### Scenario: Validate chat IDs array
- **WHEN** creating or updating a profile with `chatIds`
- **THEN** the system validates it's a non-empty array of numeric strings
- **AND** rejects empty arrays or invalid formats with HTTP 400

#### Scenario: Validate bot token in profile
- **WHEN** creating or updating a profile with `botToken`
- **THEN** the system validates it matches the pattern `\d+:[A-Za-z0-9_-]{35}`
- **AND** rejects invalid formats with HTTP 400

#### Scenario: Validate profile ID uniqueness
- **WHEN** creating a profile
- **THEN** the system checks if the ID already exists in D1
- **AND** prevents duplicate IDs

### Requirement: Profile Storage Schema
The system SHALL use a D1 database table to store profiles persistently.

#### Scenario: Store profile with timestamps
- **WHEN** a profile is created
- **THEN** the system stores `id`, `chat_ids` (as JSON), `bot_token`, `created_at`, and `updated_at` in D1

#### Scenario: Update timestamp on modification
- **WHEN** a profile is updated
- **THEN** the system updates the `updated_at` timestamp to current time
- **AND** preserves the original `created_at` value

### Requirement: Bot Token Security in Profiles
The system SHALL protect bot tokens stored in profiles from unauthorized access.

#### Scenario: Exclude token from read responses
- **WHEN** retrieving or listing profiles
- **THEN** bot tokens are never included in HTTP responses
- **AND** only chat IDs and profile metadata are returned

#### Scenario: Use token internally for sending
- **WHEN** a message is sent using a profile ID
- **THEN** the system retrieves the bot token from D1 for internal use
- **AND** never exposes it in response bodies

#### Scenario: Store tokens securely in D1
- **WHEN** a profile with bot token is created
- **THEN** the token is stored in D1 as-is (D1 access is protected by Cloudflare bindings)
- **AND** never logged or exposed in error messages

