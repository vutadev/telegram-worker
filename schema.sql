-- Telegram Worker Database Schema
-- Stores profile configurations for message forwarding

CREATE TABLE profiles (
  id TEXT PRIMARY KEY,
  chat_ids TEXT NOT NULL,  -- JSON array of chat IDs to forward messages to
  bot_token TEXT NOT NULL, -- Telegram bot token for forwarding
  created_at INTEGER NOT NULL, -- Unix timestamp
  updated_at INTEGER NOT NULL  -- Unix timestamp
);

-- Index for faster lookups by creation time
CREATE INDEX idx_profiles_created_at ON profiles(created_at);
