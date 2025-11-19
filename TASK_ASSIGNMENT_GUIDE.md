# Media Management Server - AI Agent Task Assignment Guide

## Quick Reference

**Total Estimated Time:** 6-8 weeks
**Parallelizable Tasks:** Many (see dependencies below)
**Repository:** `media-management-server`
**Main Guide:** See `IMPLEMENTATION_GUIDE.md` for detailed implementation

---

## Task Dependency Map

```
Phase 0: Setup
├── TASK 0.1: Project Init (no deps) ⏱️ 2 hours
├── TASK 0.2: Database Setup (needs 0.1) ⏱️ 3 hours
└── TASK 0.3: S3 Setup (needs 0.1) ⏱️ 2 hours

Phase 1: Backend (can parallelize)
├── TASK 1.1: Category API (needs 0.2) ⏱️ 4 hours
├── TASK 1.2: Upload API (needs 0.2, 0.3) ⏱️ 6 hours
└── TASK 1.3: Media Query API (needs 0.2) ⏱️ 5 hours

Phase 2: Frontend (can parallelize)
├── TASK 2.1: Layout/Nav (needs 0.1) ⏱️ 3 hours
├── TASK 2.2: Upload Page (needs 1.2, 2.1) ⏱️ 6 hours
└── TASK 2.3: Media Browser (needs 1.3, 2.1) ⏱️ 5 hours

Phase 3: Production (sequential)
├── TASK 3.1: Authentication (needs all) ⏱️ 4 hours
├── TASK 3.2: Bulk Operations (needs all) ⏱️ 3 hours
└── TASK 3.3: Monitoring (needs all) ⏱️ 2 hours
```

---

## AI Agent Story Cards

### 🟢 STORY 1: Project Foundation

**Agent A - Project Setup**
- **Task:** TASK 0.1
- **Goal:** Initialize Nuxt 3 + PrimeVue project
- **Prompt:**
```
Create a new Nuxt 3 project called "media-management-server" with PrimeVue UI framework.
Follow TASK 0.1 in IMPLEMENTATION_GUIDE.md exactly.
Install all dependencies, configure nuxt.config.ts with PrimeVue integration and runtime config,
create folder structure, and set up .env template. Ensure dev server runs successfully.
```

**Agent B - Database Schema**
- **Task:** TASK 0.2
- **Wait for:** Agent A completion
- **Goal:** Create Prisma schema and seed data
- **Prompt:**
```
Set up Prisma ORM with PostgreSQL for the Media Management Server.
Follow TASK 0.2 in IMPLEMENTATION_GUIDE.md.
Create schema.prisma with all models (Category, Media, Tag, MediaTag, User),
create prisma utility singleton, write seed script with default categories,
run migrations, and verify database is seeded.

See DATABASE_SETUP.md for Neon.tech configuration instructions.
```

**Agent C - S3 Configuration**
- **Task:** TASK 0.3
- **Wait for:** Agent A completion
- **Goal:** Set up AWS S3 utilities
- **Prompt:**
```
Create AWS S3 integration utilities for the Media Management Server.
Follow TASK 0.3 in IMPLEMENTATION_GUIDE.md.
Create s3.ts with upload/delete functions and unique filename generation,
create imageProcessor.ts with Sharp-based resizing and EXIF rotation,
create uploadQueue.ts with concurrency control.
Do not create AWS resources, just the code utilities.
```

---

### 🟡 STORY 2: Backend API

**Agent D - Category API**
- **Tasks:** TASK 1.1
- **Wait for:** Agent B completion
- **Goal:** Build category CRUD endpoints
- **Prompt:**
```
Create REST API endpoints for Category management in the Media Management Server.
Follow TASK 1.1 in IMPLEMENTATION_GUIDE.md.

Implement:
- /api/categories/* (GET all, POST create, PATCH update, DELETE)

Include validation with Zod, error handling, and test with curl commands.
```

**Agent E - Upload API**
- **Tasks:** TASK 1.2
- **Wait for:** Agent B, Agent C completion
- **Goal:** Build file upload endpoint with image processing
- **Prompt:**
```
Create the file upload API endpoint for the Media Management Server.
Follow TASK 1.2 in IMPLEMENTATION_GUIDE.md exactly.

Implement /api/upload.post.ts that:
1. Accepts multipart form data (file + metadata)
2. Validates file size and type
3. Processes image into 3 sizes using queue
4. Uploads all versions to S3
5. Creates database record with metadata
6. Handles tag creation/linking

Also create /api/upload/queue-status.get.ts for monitoring.
Include comprehensive error handling.
```

**Agent F - Media Query API**
- **Tasks:** TASK 1.3
- **Wait for:** Agent B completion
- **Goal:** Build media browsing and search endpoints
- **Prompt:**
```
Create REST API endpoints for browsing and managing media.
Follow TASK 1.3 in IMPLEMENTATION_GUIDE.md.

Implement:
- GET /api/media (list with filters: category, date range, search, pagination)
- DELETE /api/media/:id (delete from S3 and database)

Include proper pagination, filtering, and S3 cleanup on delete.
```

---

### 🔵 STORY 3: Frontend UI

**Agent G - Layout & Navigation**
- **Tasks:** TASK 2.1
- **Wait for:** Agent A completion
- **Goal:** Build app shell with navigation
- **Prompt:**
```
Create the main layout and navigation for Media Management Server.
Follow TASK 2.1 in IMPLEMENTATION_GUIDE.md.

Build:
- layouts/default.vue (main app layout with header and sidebar)
- Navigation menu with routes: Dashboard, Upload, Browse, Categories
- Responsive design using PrimeVue components

Use PrimeVue components, ensure active route highlighting.
```

**Agent H - Upload Interface**
- **Tasks:** TASK 2.2
- **Wait for:** Agent D, Agent E, Agent G completion
- **Goal:** Build drag-and-drop upload interface
- **Prompt:**
```
Create the bulk upload interface for Media Management Server.
Follow TASK 2.2 in IMPLEMENTATION_GUIDE.md exactly.

Build pages/upload.vue with:
- PrimeVue FileUpload with drag-and-drop
- Image preview for selected files
- Metadata form for each file (category dropdown, description textarea, tags chips)
- Form validation (require category, min 10 char description)
- Bulk upload with progress bar
- Upload to /api/upload endpoint

Handle multiple files, show upload progress, clear on success.
```

**Agent I - Media Browser**
- **Tasks:** TASK 2.3
- **Wait for:** Agent F, Agent G completion
- **Goal:** Build media browsing interface
- **Prompt:**
```
Create the media browser and gallery for Media Management Server.
Follow TASK 2.3 in IMPLEMENTATION_GUIDE.md.

Build pages/media/index.vue with:
- Filter bar (category dropdown, date range, search input)
- Grid view with thumbnails (responsive grid)
- Pagination (PrimeVue Paginator)
- Detail modal on click (show full image, metadata, tags)
- Actions: download, delete

Integrate with /api/media endpoints. Implement debounced search
and proper pagination handling.
```

---

### 🟣 STORY 4: Production Features

**Agent J - Authentication**
- **Tasks:** TASK 3.1 from PRODUCTION_GUIDE.md
- **Wait for:** All previous tasks
- **Goal:** Implement role-based access control
- **Prompt:**
```
Implement authentication and role-based permissions for Media Management Server.
Follow Section 5 in PRODUCTION_GUIDE.md.

Create:
- server/utils/permissions.ts (requireAuth, requireRole)
- Protect upload endpoint (uploader/admin roles)
- Protect delete endpoint (admin only)
- Add passwordHash field to User model

Install next-auth and bcrypt dependencies.
```

**Agent K - Bulk Operations**
- **Tasks:** TASK 3.2 from PRODUCTION_GUIDE.md
- **Wait for:** Agent J completion
- **Goal:** Create bulk edit and delete endpoints
- **Prompt:**
```
Create bulk operations API for Media Management Server.
Follow Section 8 in PRODUCTION_GUIDE.md.

Implement:
- server/api/media/bulk-update.post.ts (bulk tag/category changes)
- server/api/media/bulk-delete.post.ts (delete multiple items)

Protect with admin role requirement.
```

**Agent L - Monitoring**
- **Tasks:** TASK 3.3 from PRODUCTION_GUIDE.md
- **Wait for:** All previous tasks
- **Goal:** Add logging and error tracking
- **Prompt:**
```
Implement monitoring and logging for Media Management Server.
Follow Section 7 in PRODUCTION_GUIDE.md.

Create:
- server/utils/logger.ts (Pino logging)
- Add Sentry integration
- Add logging to upload endpoint
- Add error logging

Install pino, pino-pretty, and @sentry/nuxt dependencies.
```

---

## Parallel Execution Strategy

### Sprint 1 (Week 1): Setup Phase
**Run in parallel:**
- Agent A (Project Setup) → START IMMEDIATELY
- After Agent A completes:
  - Agent B (Database) + Agent C (S3) → PARALLEL

**Deliverable:** Working project skeleton with database and S3 utilities

---

### Sprint 2 (Week 2-3): Backend Development
**Run in parallel:**
- Agent D (Category API)
- Agent E (Upload API, waits for B+C)
- Agent F (Media Query API)

**Deliverable:** Complete REST API

---

### Sprint 3 (Week 4-5): Frontend Core
**Run in parallel:**
- Agent G (Layout) → START FIRST
- After Agent G + relevant backend completes:
  - Agent H (Upload Page)
  - Agent I (Media Browser)

**Deliverable:** Complete user interface

---

### Sprint 4 (Week 6-7): Production Features
**Run sequentially:**
- Agent J (Authentication)
- Agent K (Bulk Operations)
- Agent L (Monitoring)

**Deliverable:** Production-ready application

---

## Success Criteria

**Phase 0 Complete:**
- `npm run dev` starts successfully
- Database contains seeded categories
- S3 utility functions exist

**Phase 1 Complete:**
- All API endpoints respond correctly
- Can upload image via Postman/curl
- Can query media via API

**Phase 2 Complete:**
- Can navigate to all pages
- Can upload images through UI
- Can browse and filter media

**Phase 3 Complete:**
- Authentication working
- Bulk operations functional
- Logging enabled

---

## Agent Handoff Protocol

When an agent completes their task, provide:

1. **Completion confirmation** with acceptance criteria checked
2. **File locations** of created/modified files
3. **Test results** (API endpoints tested, UI screenshots if applicable)
4. **Dependencies satisfied** for downstream tasks
5. **Known issues** or deviations from the guide
6. **Next recommended agent** to start

Example:
```
AGENT B COMPLETE ✅

Task: TASK 0.2 - Database Setup

Completed:
✅ Prisma schema created with 5 models
✅ Migrations applied successfully
✅ Seed script run - 4 categories + 1 admin user in database

Files created:
- prisma/schema.prisma
- prisma/seed.ts
- server/utils/prisma.ts

Next steps:
- Agent D (Category API) can now start
- Agent E (Upload API) waiting for Agent C (S3)
- Agent F (Media Query) can now start

No issues encountered.
```

---

## Quick Start Command

To begin, assign Agent A with:

```
I want you to start implementing the Media Management Server project.
You are Agent A responsible for project initialization.

Read IMPLEMENTATION_GUIDE.md and follow TASK 0.1 exactly.

Create a NEW repository in /Users/sethkline/projects/media-management-server
and initialize it with Nuxt 3 + PrimeVue according to the specifications.

Report back when complete with:
1. Confirmation that `npm run dev` works
2. List of installed dependencies
3. Any issues encountered
```

---

## Estimation Summary

| Phase | Tasks | Estimated Time | Can Parallelize |
|-------|-------|----------------|-----------------|
| 0 - Setup | 3 | 7 hours | Partially |
| 1 - Backend | 3 | 15 hours | Yes |
| 2 - Frontend | 3 | 14 hours | Partially |
| 3 - Production | 3 | 9 hours | No |
| **Total** | **12** | **45 hours** | **~6 weeks with 3 agents** |

**With 3 agents working in parallel: ~6 weeks**
**With 1 agent working sequentially: ~8 weeks**

---

Ready to build! Start with Agent A. 🚀
