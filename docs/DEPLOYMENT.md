# Deployment Guide

Complete guide for deploying the Telegram Worker to Cloudflare Workers.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Local Development Setup](#local-development-setup)
- [Production Deployment](#production-deployment)
- [Database Setup](#database-setup)
- [Environment Configuration](#environment-configuration)
- [Verification](#verification)
- [Troubleshooting](#troubleshooting)
- [Rollback Procedures](#rollback-procedures)
- [Monitoring and Maintenance](#monitoring-and-maintenance)

---

## Prerequisites

Before deploying, ensure you have:

### Required Tools

1. **Node.js** (v16 or higher)
   ```bash
   node --version  # Should be v16.0.0 or higher
   ```

2. **npm** (comes with Node.js)
   ```bash
   npm --version
   ```

3. **Wrangler CLI** (installed via npm)
   ```bash
   npm install -g wrangler
   # OR install locally in project
   npm install wrangler --save-dev
   ```

### Cloudflare Account Setup

1. **Create a Cloudflare account** at [cloudflare.com](https://www.cloudflare.com)

2. **Authenticate Wrangler with Cloudflare:**
   ```bash
   wrangler login
   ```
   This opens a browser window to authorize Wrangler.

3. **Verify authentication:**
   ```bash
   wrangler whoami
   ```

### Telegram Bot Setup

1. **Create a Telegram bot:**
   - Message [@BotFather](https://t.me/BotFather) on Telegram
   - Send `/newbot` and follow the prompts
   - Save your bot token (format: `123456:ABC-DEF...`)

2. **Get your chat IDs:**
   - For personal chat: Message [@userinfobot](https://t.me/userinfobot)
   - For groups: Add bot to group, send a message, then check:
     ```bash
     curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates"
     ```
   - For channels: Add bot as admin and use channel username or ID

---

## Local Development Setup

### 1. Clone and Install

```bash
# Clone the repository
git clone <repository-url>
cd telegram-worker

# Install dependencies
npm install
```

### 2. Create Local D1 Database

```bash
# Create local database
wrangler d1 create telegram_worker_db --local
```

Note: The `--local` flag creates a database for local development only.

### 3. Configure wrangler.toml

The `wrangler.toml` file should already be configured, but verify it looks like this:

```toml
name = "telegram-worker"
main = "src/index.ts"
compatibility_date = "2025-11-02"

[[d1_databases]]
binding = "DB"
database_name = "telegram_worker_db"
database_id = "placeholder"  # This will be updated for production
```

### 4. Apply Database Schema

```bash
# Apply schema to local database
wrangler d1 execute telegram_worker_db --local --file=./schema.sql
```

Verify the schema:
```bash
wrangler d1 execute telegram_worker_db --local --command "SELECT name FROM sqlite_master WHERE type='table';"
```

You should see the `profiles` table.

### 5. Start Development Server

```bash
npm run dev
```

The worker will be available at `http://localhost:8787`.

### 6. Test Locally

```bash
# Test send-message endpoint
curl -X POST http://localhost:8787/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "chatId": "YOUR_CHAT_ID",
    "botToken": "YOUR_BOT_TOKEN",
    "content": "Test from local development!"
  }'

# Test profile creation
curl -X POST http://localhost:8787/profiles \
  -H "Content-Type: application/json" \
  -d '{
    "id": "test-profile",
    "chatIds": ["YOUR_CHAT_ID"],
    "botToken": "YOUR_BOT_TOKEN"
  }'

# Test profile usage
curl -X POST http://localhost:8787/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "profileId": "test-profile",
    "content": "Test using profile!"
  }'
```

---

## Production Deployment

### Step 1: Create Production D1 Database

**Important:** This creates a real database in your Cloudflare account.

```bash
# Create production D1 database
wrangler d1 create telegram_worker_db
```

**Expected output:**
```
✅ Successfully created DB 'telegram_worker_db'

[[d1_databases]]
binding = "DB"
database_name = "telegram_worker_db"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

**Copy the `database_id` from the output.**

### Step 2: Update wrangler.toml

Edit `wrangler.toml` and replace the placeholder database ID:

```toml
[[d1_databases]]
binding = "DB"
database_name = "telegram_worker_db"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"  # Paste your actual database ID here
```

### Step 3: Apply Schema to Production Database

```bash
# Apply schema to production database
wrangler d1 execute telegram_worker_db --remote --file=./schema.sql
```

Verify the production schema:
```bash
wrangler d1 execute telegram_worker_db --remote --command "SELECT name FROM sqlite_master WHERE type='table';"
```

### Step 4: Deploy the Worker

```bash
# Deploy to production
npm run deploy

# OR use wrangler directly
wrangler deploy
```

**Expected output:**
```
Total Upload: xxxx KiB / gzip: xxxx KiB
Uploaded telegram-worker (x.xx sec)
Published telegram-worker (x.xx sec)
  https://telegram-worker.<your-subdomain>.workers.dev
```

**Save your worker URL!**

### Step 5: Verify Deployment

```bash
# Replace with your actual worker URL
WORKER_URL="https://telegram-worker.<your-subdomain>.workers.dev"

# Test the worker
curl -X POST $WORKER_URL/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "chatId": "YOUR_CHAT_ID",
    "botToken": "YOUR_BOT_TOKEN",
    "content": "Test from production!"
  }'
```

You should receive a Telegram message and a JSON response confirming success.

---

## Database Setup

### Local Database

Local development uses SQLite stored at:
```
.wrangler/state/v3/d1/miniflare-D1DatabaseObject/<database-id>.sqlite
```

**Commands:**

```bash
# Create local database
wrangler d1 create telegram_worker_db --local

# Apply schema
wrangler d1 execute telegram_worker_db --local --file=./schema.sql

# Run SQL commands
wrangler d1 execute telegram_worker_db --local --command "SELECT * FROM profiles;"

# View all tables
wrangler d1 execute telegram_worker_db --local --command "SELECT name FROM sqlite_master WHERE type='table';"
```

### Production Database

Production uses Cloudflare's distributed D1 database.

**Commands:**

```bash
# List all databases
wrangler d1 list

# Create production database
wrangler d1 create telegram_worker_db

# Apply schema
wrangler d1 execute telegram_worker_db --remote --file=./schema.sql

# Run SQL commands
wrangler d1 execute telegram_worker_db --remote --command "SELECT * FROM profiles;"

# Export database (backup)
wrangler d1 export telegram_worker_db --remote --output=backup.sql

# Import database (restore)
wrangler d1 execute telegram_worker_db --remote --file=backup.sql
```

### Database Migrations

When updating the schema:

1. **Create a migration file:**
   ```sql
   -- migration-001-add-field.sql
   ALTER TABLE profiles ADD COLUMN new_field TEXT;
   ```

2. **Apply to local:**
   ```bash
   wrangler d1 execute telegram_worker_db --local --file=./migration-001-add-field.sql
   ```

3. **Test locally:**
   ```bash
   npm run dev
   # Test your changes
   ```

4. **Apply to production:**
   ```bash
   wrangler d1 execute telegram_worker_db --remote --file=./migration-001-add-field.sql
   ```

5. **Deploy updated worker:**
   ```bash
   npm run deploy
   ```

---

## Environment Configuration

### Secrets Management (Optional)

If you want to store default bot tokens or credentials:

```bash
# Set a secret (encrypted, not visible in dashboard)
wrangler secret put TELEGRAM_BOT_TOKEN
# Paste your token when prompted

# Set another secret
wrangler secret put FORWARD_TO_CHAT_ID
# Enter your default chat ID

# List secrets (only shows names, not values)
wrangler secret list

# Delete a secret
wrangler secret delete TELEGRAM_BOT_TOKEN
```

**Note:** The current implementation doesn't use these secrets, but they're available in the `env` object for future enhancements.

### Custom Domain (Optional)

To use a custom domain instead of `*.workers.dev`:

1. **Add a route in wrangler.toml:**
   ```toml
   routes = [
     { pattern = "api.yourdomain.com", custom_domain = true }
   ]
   ```

2. **Deploy:**
   ```bash
   wrangler deploy
   ```

3. **Configure DNS:**
   - Go to Cloudflare Dashboard → DNS
   - Add a CNAME record: `api` → `telegram-worker.<subdomain>.workers.dev`

4. **Verify:**
   ```bash
   curl https://api.yourdomain.com/profiles
   ```

---

## Verification

### Health Checks

**Test all endpoints:**

```bash
WORKER_URL="https://telegram-worker.<your-subdomain>.workers.dev"

# 1. Test send-message (direct mode)
curl -X POST $WORKER_URL/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "chatId": "YOUR_CHAT_ID",
    "botToken": "YOUR_BOT_TOKEN",
    "content": "Health check: send-message endpoint working"
  }'

# 2. Test profile creation
curl -X POST $WORKER_URL/profiles \
  -H "Content-Type: application/json" \
  -d '{
    "id": "health-check",
    "chatIds": ["YOUR_CHAT_ID"],
    "botToken": "YOUR_BOT_TOKEN"
  }'

# 3. Test profile retrieval
curl $WORKER_URL/profiles/health-check

# 4. Test profile listing
curl "$WORKER_URL/profiles?limit=10"

# 5. Test send-message (profile mode)
curl -X POST $WORKER_URL/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "profileId": "health-check",
    "content": "Health check: profile mode working"
  }'

# 6. Test profile update
curl -X PUT $WORKER_URL/profiles/health-check \
  -H "Content-Type: application/json" \
  -d '{
    "chatIds": ["YOUR_CHAT_ID", "ANOTHER_CHAT_ID"]
  }'

# 7. Test profile deletion
curl -X DELETE $WORKER_URL/profiles/health-check
```

### Monitoring Deployment

**View deployment logs:**

```bash
# View recent logs
wrangler tail

# View logs with filters
wrangler tail --format pretty

# View logs for specific deployment
wrangler tail --env production
```

**Check worker status:**

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Navigate to **Workers & Pages**
3. Click on **telegram-worker**
4. View metrics, logs, and settings

---

## Troubleshooting

### Common Deployment Issues

#### Issue: "No such database"

**Cause:** Database not created or wrong database ID in `wrangler.toml`.

**Solution:**
```bash
# List all databases
wrangler d1 list

# Verify database exists
# If not, create it:
wrangler d1 create telegram_worker_db

# Update wrangler.toml with correct database_id
```

#### Issue: "Table profiles does not exist"

**Cause:** Schema not applied to database.

**Solution:**
```bash
# Apply schema
wrangler d1 execute telegram_worker_db --remote --file=./schema.sql

# Verify table exists
wrangler d1 execute telegram_worker_db --remote --command "SELECT name FROM sqlite_master WHERE type='table';"
```

#### Issue: "Unauthorized" when running wrangler commands

**Cause:** Not logged in to Cloudflare.

**Solution:**
```bash
# Login to Cloudflare
wrangler login

# Verify authentication
wrangler whoami
```

#### Issue: "Worker exceeded size limit"

**Cause:** Bundle size too large.

**Solution:**
```bash
# Check bundle size
wrangler deploy --dry-run

# If too large, consider:
# 1. Remove unused dependencies
# 2. Use dynamic imports
# 3. Optimize code
```

#### Issue: Telegram API returns "Unauthorized"

**Cause:** Invalid bot token.

**Solution:**
1. Verify token format: `123456:ABC-DEF...`
2. Generate a new token via @BotFather
3. Update profile or request with new token

#### Issue: Telegram API returns "Chat not found"

**Cause:** Invalid chat ID or bot not in chat.

**Solution:**
1. Verify chat ID is correct (numeric string)
2. For groups/channels: Add bot to the chat
3. For private chats: Start a conversation with the bot first

### Debugging Production Issues

**Enable detailed logging:**

```bash
# Tail production logs
wrangler tail --format pretty

# Filter for errors
wrangler tail --format pretty | grep ERROR

# Save logs to file
wrangler tail > logs.txt
```

**Check D1 database contents:**

```bash
# View all profiles
wrangler d1 execute telegram_worker_db --remote --command "SELECT * FROM profiles;"

# Count profiles
wrangler d1 execute telegram_worker_db --remote --command "SELECT COUNT(*) FROM profiles;"

# Check specific profile
wrangler d1 execute telegram_worker_db --remote --command "SELECT * FROM profiles WHERE id='my-profile';"
```

**Test with verbose output:**

```bash
curl -v -X POST https://telegram-worker.<subdomain>.workers.dev/send-message \
  -H "Content-Type: application/json" \
  -d '{
    "chatId": "123456789",
    "botToken": "123456:ABC-DEF...",
    "content": "Debug test"
  }'
```

---

## Rollback Procedures

### Rollback to Previous Deployment

Wrangler doesn't have built-in rollback, but you can:

**Option 1: Redeploy from Git**

```bash
# Checkout previous commit
git log --oneline  # Find the commit hash
git checkout <commit-hash>

# Redeploy
wrangler deploy

# Return to latest
git checkout main
```

**Option 2: Use Deployment History**

1. Go to Cloudflare Dashboard
2. Navigate to Workers & Pages → telegram-worker
3. Click "Deployments" tab
4. Find previous deployment
5. Click "Rollback to this deployment"

### Database Rollback

**Restore from backup:**

```bash
# 1. Export current state (backup before rollback)
wrangler d1 export telegram_worker_db --remote --output=pre-rollback-backup.sql

# 2. Clear database (optional, if needed)
wrangler d1 execute telegram_worker_db --remote --command "DROP TABLE profiles;"

# 3. Restore from backup
wrangler d1 execute telegram_worker_db --remote --file=backup.sql
```

---

## Monitoring and Maintenance

### Cloudflare Dashboard Metrics

Monitor your worker in the Cloudflare Dashboard:

1. **Requests**: Total requests per time period
2. **Errors**: Error rate and status codes
3. **CPU Time**: Execution time per request
4. **Bandwidth**: Data transferred

### Setting Up Alerts

**Option 1: Cloudflare Notifications**

1. Go to Cloudflare Dashboard → Notifications
2. Add notification for "Worker Error Rate"
3. Set threshold (e.g., >5% errors)
4. Configure delivery method (email, webhook, PagerDuty)

**Option 2: External Monitoring**

Use services like:
- **UptimeRobot**: HTTP endpoint monitoring
- **Pingdom**: Performance monitoring
- **Datadog**: Log aggregation and alerting

**Example health check endpoint** (to be added to worker):

```typescript
// Add to src/index.ts router
if (segments[0] === 'health') {
  return new Response(JSON.stringify({ status: 'ok', timestamp: Date.now() }), {
    headers: { 'Content-Type': 'application/json' }
  });
}
```

### Database Maintenance

**Regular backups:**

```bash
# Create a backup script
cat > backup.sh << 'EOF'
#!/bin/bash
DATE=$(date +%Y%m%d-%H%M%S)
wrangler d1 export telegram_worker_db --remote --output="backups/backup-$DATE.sql"
echo "Backup created: backups/backup-$DATE.sql"
EOF

chmod +x backup.sh

# Run manually or via cron
./backup.sh
```

**Cleanup old profiles:**

```bash
# Delete profiles older than 90 days
NINETY_DAYS_AGO=$(($(date +%s) - 90*24*60*60))

wrangler d1 execute telegram_worker_db --remote --command \
  "DELETE FROM profiles WHERE created_at < $NINETY_DAYS_AGO;"
```

### Performance Optimization

**Monitor slow queries:**

```bash
# Check database size
wrangler d1 execute telegram_worker_db --remote --command \
  "SELECT page_count * page_size as size FROM pragma_page_count(), pragma_page_size();"

# Analyze table
wrangler d1 execute telegram_worker_db --remote --command "ANALYZE profiles;"
```

**Optimize indexes:**

```sql
-- Add index for common queries (already in schema.sql)
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON profiles(created_at);

-- Add more indexes if needed
CREATE INDEX IF NOT EXISTS idx_profiles_updated_at ON profiles(updated_at);
```

### Updating Dependencies

```bash
# Check for outdated packages
npm outdated

# Update wrangler
npm install wrangler@latest --save-dev

# Update TypeScript
npm install typescript@latest --save-dev

# Update all dependencies
npm update

# Test locally after updates
npm run dev

# Deploy if tests pass
npm run deploy
```

---

## Security Checklist

Before going to production:

- [ ] Bot tokens are never committed to version control
- [ ] `.env` files are in `.gitignore`
- [ ] Production database uses unique ID (not the same as local)
- [ ] Wrangler is authenticated with correct Cloudflare account
- [ ] Bot has minimal permissions in Telegram groups
- [ ] Consider adding API authentication (API keys, JWT)
- [ ] Set up Cloudflare Rate Limiting rules
- [ ] Enable Cloudflare Bot Fight Mode (if applicable)
- [ ] Set up monitoring and alerts
- [ ] Regular database backups configured
- [ ] Review Cloudflare Workers logs regularly
- [ ] Test rollback procedures

---

## CI/CD Integration

### GitHub Actions Example

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloudflare Workers

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    name: Deploy
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Deploy to Cloudflare Workers
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}

      - name: Verify deployment
        run: |
          curl -f ${{ secrets.WORKER_URL }}/profiles || exit 1
```

**Setup:**

1. Create Cloudflare API Token:
   - Go to Cloudflare Dashboard → My Profile → API Tokens
   - Create Token with "Edit Cloudflare Workers" permissions

2. Add secrets to GitHub:
   - Go to repository → Settings → Secrets
   - Add `CLOUDFLARE_API_TOKEN`
   - Add `WORKER_URL`

---

## Getting Help

If you encounter issues:

1. **Check logs:** `wrangler tail`
2. **Review documentation:** [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
3. **Check D1 status:** [Cloudflare Status](https://www.cloudflarestatus.com/)
4. **Community:** [Cloudflare Discord](https://discord.gg/cloudflaredev)
5. **Telegram Bot API:** [Official Documentation](https://core.telegram.org/bots/api)

---

## Quick Reference

**Common Commands:**

```bash
# Development
npm run dev                                          # Start local server
wrangler d1 execute DB --local --file=schema.sql    # Apply schema locally

# Deployment
npm run deploy                                       # Deploy to production
wrangler d1 execute DB --remote --file=schema.sql   # Apply schema to production

# Database
wrangler d1 list                                     # List databases
wrangler d1 execute DB --remote --command "SQL"     # Run SQL command
wrangler d1 export DB --remote --output=backup.sql  # Backup database

# Monitoring
wrangler tail                                        # View live logs
wrangler tail --format pretty                        # View formatted logs
wrangler deployments list                            # List deployments

# Secrets
wrangler secret put SECRET_NAME                      # Add secret
wrangler secret list                                 # List secrets
```

**Deployment Checklist:**

- [ ] Install dependencies: `npm install`
- [ ] Create production database: `wrangler d1 create telegram_worker_db`
- [ ] Update `wrangler.toml` with database ID
- [ ] Apply schema: `wrangler d1 execute telegram_worker_db --remote --file=./schema.sql`
- [ ] Deploy worker: `npm run deploy`
- [ ] Test endpoints with production URL
- [ ] Set up monitoring and alerts
- [ ] Configure backups

---

**Deployment complete!** Your Telegram Worker is now live and ready to forward messages.
