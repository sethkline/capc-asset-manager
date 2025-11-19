# Setting Up Neon.tech PostgreSQL Database

## Why Neon.tech?

- **Free tier:** 0.5GB storage, unlimited compute
- **Auto-pause:** Pauses after 5 minutes of inactivity (saves resources)
- **MCP Server:** Manage database directly from Claude Code
- **PostgreSQL:** Compatible with Prisma
- **Zero cost:** Perfect for low-to-medium traffic applications

---

## Setup Option 1: Using Neon MCP Server (Recommended with Claude Code)

### Step 1: Install Neon MCP Server

Add this to your Claude Code MCP settings:

**Using Remote Hosted Server:**
```json
{
  "mcpServers": {
    "neon": {
      "url": "https://mcp.neon.tech",
      "oauth": {
        "provider": "neon"
      }
    }
  }
}
```

**Or Local Server:**
```json
{
  "mcpServers": {
    "neon": {
      "command": "npx",
      "args": ["-y", "@neondatabase/mcp-server-neon"],
      "env": {
        "NEON_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

### Step 2: Create Database via Claude

Ask Claude:
```
"Create a new Neon project called 'media-management-db' with PostgreSQL 16"
```

Then:
```
"Show me the connection string for media-management-db"
```

Copy the connection string to your `.env`:
```env
DATABASE_URL="postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require"
```

### Step 3: Run Migrations

```bash
npx prisma migrate dev --name init
npx prisma generate
npx prisma db seed
```

---

## Setup Option 2: Manual Setup (Without MCP)

### Step 1: Create Neon Account

1. Go to https://neon.tech
2. Sign up (no credit card required)
3. Free tier automatically selected

### Step 2: Create Project

1. Click "Create Project"
2. Project name: `media-management-db`
3. Region: Choose closest to you
4. PostgreSQL version: 16
5. Click "Create project"

### Step 3: Get Connection String

1. After creation, click "Connection Details"
2. Copy the connection string
3. Add to `.env`:

```env
DATABASE_URL="postgresql://user:password@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require"
```

### Step 4: Run Migrations

```bash
npx prisma migrate dev --name init
npx prisma generate
npx prisma db seed
```

---

## What You Can Do with Neon MCP Server

### Database Management
```
"List all my Neon projects"
"Show details for media-management-db"
"Show me all tables in the database"
```

### Queries
```
"Run this query: SELECT COUNT(*) FROM Media"
"Show me the 10 most recent uploads"
"List all categories with media counts"
```

### Branching (Testing Safe Migrations)
```
"Create a branch called 'test-migration' from main"
"List all branches"
"Delete branch test-migration"
```

Branching is perfect for testing migrations without affecting production!

---

## Database Configuration

### Auto-Pause
- Default: Pauses after 5 minutes of inactivity
- First query after pause: ~500ms to resume
- Subsequent queries: Normal speed
- Perfect for low-traffic applications

### Storage Limits (Free Tier)
- 0.5 GB storage
- Sufficient for ~10,000-50,000 media records (metadata only)
- Images stored in S3, not database

### Upgrade Path
If you exceed free tier:
- Paid tier: $19/month
- 10 GB storage included
- Still cheaper than most alternatives

---

## Backup & Restore

### Manual Backup
```bash
# Add to package.json scripts
"backup": "pg_dump $DATABASE_URL > backups/db-$(date +%Y-%m-%d).sql"
```

### Restore
```bash
psql $DATABASE_URL < backups/db-2024-12-01.sql
```

### Branching (Better than Backups!)

Create a snapshot:
```
"Create a branch called 'backup-dec-2024' from main"
```

Restore later:
```
"Reset main branch to match backup-dec-2024"
```

**Benefits:**
- Instant (no dump/restore time)
- Point-in-time recovery
- Test migrations on branches first

---

## Testing Migrations Safely

1. Create test branch:
```
"Create a branch called 'migration-test' from main"
```

2. Test migration on branch:
```bash
DATABASE_URL="postgresql://...branch-connection..." npx prisma migrate dev
```

3. Verify:
```
"Compare schema between main and migration-test"
```

4. Apply to main:
```bash
DATABASE_URL="postgresql://...main-connection..." npx prisma migrate deploy
```

---

## Troubleshooting

### "Database is paused" error
**Normal!** The database auto-resumes. Wait ~500ms and retry.

### Connection string format
**Correct format:**
```
postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
```

**Important:** Don't forget `?sslmode=require` at the end!

### MCP server not responding
1. Check MCP server is running in Claude Code settings
2. Verify API key (if using local server)
3. Try OAuth connection (if using remote server)

---

## Environment Variables

Add these to your `.env`:

```env
# Database
DATABASE_URL="postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require"

# AWS S3
AWS_ACCESS_KEY_ID="your-key"
AWS_SECRET_ACCESS_KEY="your-secret"
AWS_REGION="us-east-1"
AWS_S3_BUCKET="media-storage"

# CDN
CDN_URL="https://d1234567.cloudfront.net"

# Optional: Monitoring
SENTRY_DSN="..."
```

---

## Integration with Implementation Guide

When following `IMPLEMENTATION_GUIDE.md` TASK 0.2:

1. Set up Neon database (this guide)
2. Copy connection string to `.env`
3. Continue with Prisma schema creation
4. Run migrations
5. Seed database

Everything else is the same - Prisma works identically with Neon!

---

## Cost Summary

| Service | Free Tier | Monthly Cost |
|---------|-----------|--------------|
| **Neon.tech** | 0.5GB, auto-pause | $0 |
| **Vercel** | Hobby | $0 |
| **AWS S3** | Pay-as-you-go | ~$2-5 |
| **CloudFront** | Pay-as-you-go | ~$1-3 |
| **Total** | | **~$3-8/month** |

---

## Next Steps

1. Set up Neon database (using option 1 or 2)
2. Copy connection string to `.env`
3. Return to `IMPLEMENTATION_GUIDE.md` TASK 0.2
4. Complete Prisma schema and migrations

Ready to build! 🚀
