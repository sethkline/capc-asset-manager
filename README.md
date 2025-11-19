# Media Management Server

A production-ready web-based media management system for uploading, processing, organizing, and serving media files with automatic image optimization, cloud storage, and comprehensive tagging.

## Features

- **Drag-and-drop upload** with bulk processing
- **Automatic image optimization** (3 sizes: original, standard, thumbnail)
- **EXIF auto-rotation** for correct orientation
- **Cloud storage** with AWS S3 + CloudFront CDN
- **Comprehensive tagging** and categorization
- **Full-text search** and advanced filtering
- **RESTful API** for external integrations
- **Production-ready** with authentication, logging, and backups

## Technology Stack

- **Frontend:** Nuxt 3, Vue 3, PrimeVue
- **Backend:** Nuxt Server API, Prisma ORM
- **Database:** PostgreSQL (Neon.tech)
- **Storage:** AWS S3 + CloudFront
- **Image Processing:** Sharp
- **Authentication:** NextAuth
- **Monitoring:** Pino + Sentry

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- AWS account with S3 bucket
- Neon.tech account (free tier)

### Installation

1. **Clone and install:**
```bash
git clone <repository-url>
cd media-management-server
npm install
```

2. **Set up database:**

See `DATABASE_SETUP.md` for detailed instructions.

Quick version:
- Create Neon.tech project
- Copy connection string to `.env`

3. **Configure environment:**

Create `.env` file:
```env
DATABASE_URL="postgresql://..."
AWS_ACCESS_KEY_ID="your-key"
AWS_SECRET_ACCESS_KEY="your-secret"
AWS_REGION="us-east-1"
AWS_S3_BUCKET="media-storage"
CDN_URL="https://d1234567.cloudfront.net"
```

4. **Initialize database:**
```bash
npx prisma migrate dev --name init
npx prisma generate
npx prisma db seed
```

5. **Run development server:**
```bash
npm run dev
```

Visit `http://localhost:3000`

## Documentation

This project includes comprehensive documentation for both AI agents and human developers:

### For AI Agents (Parallel Development)

1. **[PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md)** - High-level architecture and features
2. **[IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md)** - Detailed step-by-step implementation
3. **[TASK_ASSIGNMENT_GUIDE.md](TASK_ASSIGNMENT_GUIDE.md)** - Agent assignments and parallelization
4. **[AI_AGENT_PROMPTS.md](AI_AGENT_PROMPTS.md)** - Ready-to-use prompts for each agent
5. **[DATABASE_SETUP.md](DATABASE_SETUP.md)** - Neon.tech PostgreSQL setup
6. **[PRODUCTION_GUIDE.md](PRODUCTION_GUIDE.md)** - Production hardening and security

### For Developers

- **README.md** (this file) - Getting started and overview
- **[DATABASE_SETUP.md](DATABASE_SETUP.md)** - Database configuration
- **[PRODUCTION_GUIDE.md](PRODUCTION_GUIDE.md)** - Production deployment

## Project Structure

```
media-management-server/
├── components/          # Vue components
├── layouts/            # Nuxt layouts
├── pages/              # Application pages
│   ├── index.vue       # Dashboard
│   ├── upload.vue      # Upload interface
│   ├── media/          # Media browser
│   └── categories/     # Category management
├── server/
│   ├── api/           # API endpoints
│   │   ├── categories/
│   │   ├── media/
│   │   └── upload.post.ts
│   └── utils/         # Server utilities
│       ├── prisma.ts
│       ├── s3.ts
│       ├── imageProcessor.ts
│       └── uploadQueue.ts
├── prisma/
│   ├── schema.prisma  # Database schema
│   └── seed.ts        # Seed data
└── public/            # Static assets
```

## API Endpoints

### Categories
- `GET /api/categories` - List all categories
- `POST /api/categories` - Create category
- `PATCH /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete/archive category

### Media
- `GET /api/media` - List media (with filters)
- `POST /api/upload` - Upload media file
- `DELETE /api/media/:id` - Delete media
- `GET /api/upload/queue-status` - Check upload queue

### Bulk Operations (Admin Only)
- `POST /api/media/bulk-update` - Bulk tag/category updates
- `POST /api/media/bulk-delete` - Bulk delete

### Manifests
- `GET /api/manifests/:category` - Generate manifest for category

## Development

### Running Tests

```bash
npm run test
```

### Database Migrations

```bash
# Create migration
npx prisma migrate dev --name description

# Apply migrations
npx prisma migrate deploy

# Reset database
npx prisma migrate reset
```

### Database Management with Claude Code

If using Neon MCP server in Claude Code:

```
"Show me all media uploaded today"
"Create a backup branch called backup-2024-12"
"List all categories with media counts"
```

## Production Deployment

### 1. Set up production database

See `DATABASE_SETUP.md` - same Neon.tech database works for production!

### 2. Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### 3. Configure environment variables in Vercel

Add all variables from `.env` to Vercel project settings.

### 4. Enable Vercel Cron (for backups)

Create `vercel.json`:
```json
{
  "crons": [{
    "path": "/api/cron/daily-backup",
    "schedule": "0 2 * * *"
  }]
}
```

### 5. Test production deployment

- Upload test image
- Verify S3 storage
- Check database connection
- Test media browser

## Security Features

- **RBAC:** Role-based access control (admin/uploader/viewer)
- **Authentication:** NextAuth with secure password hashing
- **File validation:** Type and size limits
- **EXIF stripping:** Remove metadata for privacy
- **Queue limits:** Prevent server overload
- **Unique filenames:** SHA-256 hash + UUID prevents collisions

## Performance Optimizations

- **Concurrency control:** Max 3 simultaneous image processing
- **Upload queue:** Prevents memory overload
- **CloudFront CDN:** Fast global content delivery
- **Auto-pausing database:** Neon.tech reduces costs
- **Image optimization:** Sharp for fast processing

## Backup & Recovery

### Automated Backups

Backups run daily at 2 AM (Vercel Cron):
- Database dump to S3
- JSON metadata export
- Automatic rotation

### Manual Backup

```bash
npm run backup
```

### Restore from Backup

```bash
psql $DATABASE_URL < backups/db-2024-12-01.sql
```

### Using Neon Branches

```
"Create a branch called 'backup-today' from main"
```

Restore:
```
"Reset main branch to match backup-today"
```

## Monitoring

### Logs

Development:
```bash
npm run dev
# Logs output to console with pino-pretty
```

Production:
- Logs sent to Sentry
- Pino structured logging
- Queue statistics available at `/api/upload/queue-status`

### Error Tracking

Configure Sentry:
```env
SENTRY_DSN="https://..."
```

## Troubleshooting

### Upload fails with "File too large"
- Check file size (max 10MB)
- Increase limit in `nuxt.config.ts` if needed

### Images appear sideways
- EXIF rotation should handle this automatically
- Check `imageProcessor.ts` has `.rotate()` call

### Database connection fails
- Verify `DATABASE_URL` in `.env`
- Check Neon.tech project is active
- Ensure `?sslmode=require` in connection string

### Queue status shows high pending count
- Normal during bulk uploads
- Queue processes 3 images at a time
- Monitor `/api/upload/queue-status`

## Cost Estimate

| Service | Tier | Monthly Cost |
|---------|------|--------------|
| Neon.tech | Free (0.5GB) | $0 |
| Vercel | Hobby | $0 |
| AWS S3 | Pay-as-you-go | ~$2-5 |
| CloudFront | Pay-as-you-go | ~$1-3 |
| **Total** | | **~$3-8/month** |

## Contributing

See `TASK_ASSIGNMENT_GUIDE.md` for development workflow.

## License

MIT

## Support

For issues or questions:
- Check documentation in `/docs`
- Review `IMPLEMENTATION_GUIDE.md`
- Check `PRODUCTION_GUIDE.md` for production issues

---

Built with Nuxt 3 🚀
