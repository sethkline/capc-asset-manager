# Media Management Server - Project Overview

## Executive Summary

**Problem:** Manual media file management, inconsistent organization, lack of metadata/tagging, and manual processing workflows.

**Solution:** Web-based media management server for uploading, processing, and managing media files with automatic resizing, cloud storage, mandatory tagging, and API access.

**Timeline:** 4-6 weeks with parallel development, 8-10 weeks solo
**Budget:** $0-50/month (Vercel free tier, Neon.tech free tier, minimal S3 costs)

---

## Technical Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                  Media Management Server                     │
│                    (Nuxt 3 Application)                      │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Frontend (Vue 3 + PrimeVue)                                │
│  ├─ Upload Interface (drag-and-drop, bulk upload)           │
│  ├─ Media Browser (gallery, search, filter)                 │
│  ├─ Category Manager (CRUD)                                 │
│  └─ Dashboard (statistics)                                   │
│                                                              │
│  Backend (Nuxt Server API)                                  │
│  ├─ /api/upload → Media processing → S3                     │
│  ├─ /api/media → Query/filter                               │
│  ├─ /api/categories → Management                            │
│  ├─ /api/tags → Autocomplete                                │
│  └─ /api/manifests → External integration                   │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│                      Data Layer                              │
│                                                              │
│  PostgreSQL (Neon.tech)         AWS S3 + CloudFront         │
│  ├─ Media metadata              ├─ original/ (full size)    │
│  ├─ Categories                  ├─ standard/ (optimized)    │
│  ├─ Tags                        └─ thumbnail/ (preview)     │
│  └─ MediaTag (many-to-many)                                 │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## Core Features

### 1. Media Upload System
- Drag-and-drop interface (PrimeVue FileUpload)
- Bulk upload (multiple files at once)
- Real-time preview before upload
- Progress tracking per file

### 2. Automatic Image Processing
- 3 versions: original, standard (1920x1080), thumbnail (400x300)
- JPEG compression (85% quality)
- Auto-rotation based on EXIF data
- Metadata extraction (dimensions, orientation)

### 3. Mandatory Tagging System
- **Required:** Category, Upload Date, Description (min 10 chars)
- **Optional:** Custom tags with autocomplete
- Cannot upload without completing required fields
- Duplicate filename detection with unique naming

### 4. Category Management
- Default categories or custom categories
- Add custom categories dynamically
- Edit category metadata (name, icon, description)
- Archive (not delete) categories with media

### 5. Media Browser
- Responsive grid gallery (thumbnails)
- Filter by: category, date range, tags
- Search descriptions (full-text)
- Pagination (50 per page)
- Detail modal with full-size preview
- Download original
- Edit metadata
- Delete (removes from S3 + database)

### 6. S3 Integration
- Organized structure: `s3://bucket/{category}/{year}/{size}/{filename}`
- CloudFront CDN for fast delivery
- Public URLs for all media
- JSON manifest generation per category

### 7. API Access
- `/api/manifests/{category}` endpoint
- Auto-generate media lists
- Direct CDN URLs (no local storage needed)
- Build-time or runtime fetching

---

## Database Schema

```typescript
Category {
  id, name, displayName, icon, description
  ↓
  media[] → Media
}

Media {
  id, filename, description, uploadDate
  fileSize, width, height, orientation
  s3KeyOriginal, s3KeyStandard, s3KeyThumbnail
  urlOriginal, urlStandard, urlThumbnail
  ↓
  categoryId → Category
  tags[] → MediaTag → Tag
}

Tag {
  id, name, type (people|location|custom)
  ↓
  media[] → MediaTag → Media
}

User {
  id, email, name, passwordHash, role
  ↓
  media[] → Media
}
```

---

## Implementation Phases

### Phase 0: Setup (Week 1)
**Goal:** Project foundation
- Initialize Nuxt 3 + PrimeVue
- Set up Prisma + PostgreSQL (Neon.tech)
- Create S3 utilities
- Seed default categories

**Deliverable:** Dev server running with database

### Phase 1: Backend API (Week 2-3)
**Goal:** Complete REST API
- Category CRUD endpoints
- Tag management endpoints
- Upload endpoint (with image processing)
- Media query/filter endpoints
- Manifest generation endpoints

**Deliverable:** Fully functional API (testable with curl/Postman)

### Phase 2: Frontend UI (Week 4-5)
**Goal:** User interface
- Layout with navigation
- Category management page
- Upload interface (drag-and-drop)
- Media browser/gallery

**Deliverable:** Complete web application

### Phase 3: Polish (Week 6)
**Goal:** Production-ready
- Dashboard with statistics
- Toast notifications
- Error handling
- Integration documentation

**Deliverable:** Polished UX

### Phase 4: Deploy (Week 7)
**Goal:** Live production
- Set up production database (Neon.tech)
- Deploy to Vercel
- Configure S3/CloudFront
- Test end-to-end

**Deliverable:** Live application

---

## Cost Breakdown

| Service | Tier | Monthly Cost |
|---------|------|--------------|
| **Vercel** | Hobby (free) | $0 |
| **Neon.tech** | Free (0.5GB, auto-pause) | $0 |
| **AWS S3** | Pay-as-you-go | ~$2-5 |
| **CloudFront** | Pay-as-you-go | ~$1-3 |
| **Total** | | **~$3-8/month** |

**Why Neon.tech?**
- Auto-pauses after 5 min inactivity (perfect for low-traffic use)
- Has MCP server (manage database from Claude Code)
- Free tier: 0.5GB storage, unlimited compute
- PostgreSQL (compatible with Prisma)
- **Saves $180/year** vs separate paid database

---

## Documentation Structure

**For AI Agents:**
1. `IMPLEMENTATION_GUIDE.md` - Detailed technical specs for each task
2. `TASK_ASSIGNMENT_GUIDE.md` - Task breakdown with dependencies and agent assignments
3. `PROJECT_OVERVIEW.md` (this file) - High-level summary
4. `DATABASE_SETUP.md` - Neon.tech database setup with MCP server
5. `PRODUCTION_GUIDE.md` - Production hardening and security
6. `AI_AGENT_PROMPTS.md` - Ready-to-use prompts for different agents

**For Users:**
- README.md - User guide, setup instructions
- Integration docs - How to connect to external systems
- API documentation - Endpoint reference

---

## Technology Stack

**Framework:** Nuxt 3 (Vue 3 with SSR)
**UI Library:** PrimeVue (component library)
**Backend:** Nuxt Server API routes
**Database:** PostgreSQL (via Neon.tech)
**ORM:** Prisma
**Storage:** AWS S3 + CloudFront CDN
**Image Processing:** Sharp (Node.js)
**Authentication:** Nuxt Auth Utils or NextAuth
**MCP:** Neon MCP Server (manage database from Claude Code)

---

## Success Criteria

**MVP Complete When:**
1. Can upload media via web interface
2. Images automatically resize to 3 versions
3. Media stored in S3 with CDN URLs
4. Can tag media with categories and metadata
5. Can browse/search/filter media library
6. Can manage categories dynamically
7. Manifests generate correctly
8. Deployed to production (accessible URL)
9. Documentation complete

---

## Next Steps

**To begin implementation:**

1. **Read detailed guide:** `IMPLEMENTATION_GUIDE.md`
2. **Assign first agent:** Follow `TASK_ASSIGNMENT_GUIDE.md` → Agent A (Project Setup)
3. **Set up infrastructure:** Create AWS account, get S3 bucket
4. **Start building:** Follow task sequence in guide

**First command:**
```bash
npx nuxi@latest init media-management-server
```

---

## Project Metrics (Estimated)

**Lines of Code:**
- Backend API: ~800 lines
- Frontend Components: ~1200 lines
- Database Schema: ~150 lines
- Utilities: ~300 lines
- **Total: ~2500 lines**

**File Count:**
- API endpoints: 12 files
- Vue components: 8 files
- Pages: 5 files
- Utilities: 4 files
- Config: 3 files
- **Total: ~35 files**

Ready to build? Start with Agent A in `TASK_ASSIGNMENT_GUIDE.md`! 🚀
