# AI Agent Setup Prompts

This file contains ready-to-use prompts for AI agents to implement the Media Management Server. Each prompt is self-contained and can be copied directly to an AI agent.

---

## 🟢 Phase 0: Project Setup

### Agent A - Project Initialization

```
You are Agent A implementing the Media Management Server.

Task: Initialize Nuxt 3 project with PrimeVue and all dependencies

Location: Create new directory at /Users/sethkline/projects/media-management-server

Instructions:
1. Read IMPLEMENTATION_GUIDE.md in /Users/sethkline/projects/capc-banquet-asset-manager/
2. Follow TASK 0.1 exactly
3. Create new project directory
4. Run: npx nuxi@latest init .
5. Install ALL dependencies listed in TASK 0.1
6. Configure nuxt.config.ts with:
   - PrimeVue integration
   - Runtime config for database and AWS
   - All required components
7. Create folder structure (components/, server/api/, server/utils/, prisma/)
8. Create .env template
9. Create .gitignore
10. Verify npm run dev works

Report when complete with:
- Confirmation dev server runs
- List of installed dependencies
- Any issues encountered

Do NOT proceed to database setup - Agent B will handle that.
```

---

### Agent B - Database Setup

```
You are Agent B implementing the Media Management Server.

Task: Set up Prisma ORM with PostgreSQL database schema

Prerequisites: Agent A must be complete (project initialized)

Location: /Users/sethkline/projects/media-management-server

Instructions:
1. Read IMPLEMENTATION_GUIDE.md TASK 0.2
2. Read DATABASE_SETUP.md for Neon.tech setup
3. Initialize Prisma: npx prisma init
4. Create prisma/schema.prisma with ALL models:
   - Category (with media relation)
   - Media (with category, user, tags relations)
   - Tag (with media relation)
   - MediaTag (junction table)
   - User (with passwordHash field and media relation)
5. Create server/utils/prisma.ts (singleton pattern)
6. Create prisma/seed.ts with:
   - 4 default categories (photos, videos, documents, graphics)
   - 1 admin user
7. Add seed script to package.json
8. Install tsx: npm install -D tsx
9. Run migrations: npx prisma migrate dev --name init
10. Generate client: npx prisma generate
11. Seed database: npx prisma db seed

Note: Use Neon.tech for database (see DATABASE_SETUP.md)
- Free tier: 0.5GB
- Auto-pause after 5 min
- Get connection string and add to .env as DATABASE_URL

Report when complete with:
- Confirmation migrations ran
- Confirmation seed data loaded (4 categories, 1 user)
- Any issues encountered

Next agents can start: Agent C (S3), Agent D (Category API), Agent F (Media API)
```

---

### Agent C - S3 Utilities

```
You are Agent C implementing the Media Management Server.

Task: Create AWS S3 integration utilities and image processing

Prerequisites: Agent A must be complete (project initialized)

Location: /Users/sethkline/projects/media-management-server

Instructions:
1. Read IMPLEMENTATION_GUIDE.md TASK 0.3
2. Create server/utils/s3.ts with:
   - s3Client (AWS SDK client)
   - generateUniqueFilename(originalFilename, buffer) → uses crypto for UUID + SHA-256 hash
   - generateS3Key(category, filename, size) → creates S3 path
   - uploadToS3(key, buffer, contentType) → uploads to S3
   - deleteFromS3(key) → deletes from S3
3. Create server/utils/imageProcessor.ts with:
   - getImageMetadata(buffer) → extracts width, height, orientation
   - resizeImage(buffer, width, height, fit) → uses Sharp
   - processImageForUpload(originalBuffer) → creates 3 versions:
     * Rotates based on EXIF (sharp().rotate())
     * Original (rotated, EXIF stripped)
     * Standard 1920x1080
     * Thumbnail 400x300
4. Create server/utils/uploadQueue.ts with:
   - imageProcessingQueue (p-queue with concurrency: 3)
   - getQueueStats() → returns pending, size, isPaused

Implementation notes:
- Use crypto.randomUUID() for UUID
- Use crypto.createHash('sha256') for content hash
- Use sharp for image processing
- Strip EXIF with .withMetadata(false)
- Auto-rotate with .rotate() before processing

Do NOT create actual AWS resources - just the utility functions.

Report when complete with:
- Confirmation all 3 utility files created
- Code examples of key functions
- Any issues encountered

Next agent can start: Agent E (Upload API)
```

---

## 🟡 Phase 1: Backend API

### Agent D - Category API

```
You are Agent D implementing the Media Management Server.

Task: Create Category CRUD API endpoints

Prerequisites: Agent B complete (database schema)

Location: /Users/sethkline/projects/media-management-server

Instructions:
1. Read IMPLEMENTATION_GUIDE.md TASK 1.1
2. Create server/api/categories/index.get.ts:
   - List all categories (with media count)
   - Support archived filter
   - Order by displayName
3. Create server/api/categories/index.post.ts:
   - Create new category
   - Validate with Zod (name must be lowercase alphanumeric + dashes)
   - Check for duplicates
4. Create server/api/categories/[id].patch.ts:
   - Update category (displayName, description, icon, archived)
   - Validate with Zod
5. Create server/api/categories/[id].delete.ts:
   - If category has media: archive it
   - If category is empty: delete it
   - Return appropriate response

Include:
- Zod validation schemas
- Error handling (404, 400)
- Proper HTTP status codes

Test with curl:
```bash
# List categories
curl http://localhost:3000/api/categories

# Create category
curl -X POST http://localhost:3000/api/categories \
  -H "Content-Type: application/json" \
  -d '{"name":"test","displayName":"Test Category","icon":"📁"}'
```

Report when complete with:
- Confirmation all endpoints work
- Test results
- Any issues encountered

Next agents can start: Agent H (Upload Page UI)
```

---

### Agent E - Upload API with Queue

```
You are Agent E implementing the Media Management Server.

Task: Create file upload API endpoint with image processing and S3 upload

Prerequisites:
- Agent B complete (database)
- Agent C complete (S3 utilities)

Location: /Users/sethkline/projects/media-management-server

Instructions:
1. Read IMPLEMENTATION_GUIDE.md TASK 1.2
2. Read PRODUCTION_GUIDE.md sections 1-4 for production features
3. Create server/api/upload.post.ts:
   - Accept multipart form data (file + metadata JSON)
   - Validate file size (max 10MB from config)
   - Validate file type (JPG, PNG, WEBP only)
   - Validate metadata with Zod (categoryId, description min 10 chars, tags array)
   - Generate unique filename using generateUniqueFilename()
   - Add to imageProcessingQueue
   - Process image (3 versions with EXIF rotation)
   - Upload all 3 versions to S3
   - Create Media record in database
   - Create/link tags
   - Return complete media object with relations
4. Create server/api/upload/queue-status.get.ts:
   - Return getQueueStats()
   - Shows pending, size, isPaused

Key implementation details:
- Use imageProcessingQueue.add() to prevent server overload
- File size limit from config.maxFileSize (10MB)
- Unique filenames prevent collisions
- EXIF rotation in processImageForUpload
- S3 keys: {category}/{year}/{size}/{filename}

Test with curl:
```bash
curl -X POST http://localhost:3000/api/upload \
  -F "file=@test.jpg" \
  -F 'metadata={"categoryId":"xxx","description":"Test image upload","tags":["test"]}'
```

Report when complete with:
- Confirmation upload works
- Test with actual image file
- Verification S3 upload works (or mock)
- Queue status endpoint works
- Any issues encountered

Next agents can start: Agent H (Upload Page UI)
```

---

### Agent F - Media Query API

```
You are Agent F implementing the Media Management Server.

Task: Create Media browsing and management API endpoints

Prerequisites: Agent B complete (database)

Location: /Users/sethkline/projects/media-management-server

Instructions:
1. Read IMPLEMENTATION_GUIDE.md TASK 1.3
2. Create server/api/media/index.get.ts:
   - List media with pagination (default 50 per page)
   - Support filters:
     * categoryId
     * startDate/endDate (uploadDate range)
     * search (description contains, case-insensitive)
     * tags (comma-separated)
   - Include relations: category, tags
   - Order by uploadDate DESC
   - Return: { media: [], pagination: { page, limit, total, totalPages } }
3. Create server/api/media/[id].delete.ts:
   - Get media record
   - Delete from S3 (all 3 versions)
   - Delete from database (cascade deletes tags)
   - Return { deleted: true }

Key features:
- Pagination with page and limit query params
- Full-text search on description
- Tag filtering with array
- Proper error handling

Test with curl:
```bash
# List all media
curl http://localhost:3000/api/media

# Filter by category
curl http://localhost:3000/api/media?categoryId=xxx

# Search
curl http://localhost:3000/api/media?search=test

# Paginate
curl http://localhost:3000/api/media?page=2&limit=20
```

Report when complete with:
- Confirmation endpoints work
- Test results for filtering and pagination
- Any issues encountered

Next agents can start: Agent I (Media Browser UI)
```

---

## 🔵 Phase 2: Frontend UI

### Agent G - Layout & Navigation

```
You are Agent G implementing the Media Management Server.

Task: Create main application layout and navigation

Prerequisites: Agent A complete (Nuxt project initialized)

Location: /Users/sethkline/projects/media-management-server

Instructions:
1. Read IMPLEMENTATION_GUIDE.md TASK 2.1
2. Create layouts/default.vue:
   - Header with logo and title "Media Manager"
   - Sidebar with navigation menu
   - Main content area with <slot />
   - Responsive design
3. Navigation menu items:
   - Dashboard (/)
   - Upload Media (/upload)
   - Browse Media (/media)
   - Categories (/categories)
4. Use PrimeVue components
5. Implement active route highlighting
6. Create pages/index.vue:
   - Placeholder dashboard
   - Will be populated later

Styling:
- Use Tailwind classes (already configured)
- PrimeVue theme: lara-light-blue
- Gray background (#f9fafb)
- White sidebar and header

Test:
- Navigate to all routes
- Verify active state highlighting
- Check responsive behavior

Report when complete with:
- Confirmation layout renders
- Screenshot of navigation
- Any issues encountered

Next agents can start: Agent H (Upload Page), Agent I (Media Browser)
```

---

### Agent H - Upload Interface

```
You are Agent H implementing the Media Management Server.

Task: Create drag-and-drop upload interface with metadata forms

Prerequisites:
- Agent D complete (Category API)
- Agent E complete (Upload API)
- Agent G complete (Layout)

Location: /Users/sethkline/projects/media-management-server

Instructions:
1. Read IMPLEMENTATION_GUIDE.md TASK 2.2
2. Create pages/upload.vue:
   - PrimeVue FileUpload component (drag-and-drop, multiple files)
   - Empty state with upload icon
   - File preview list with thumbnails
   - Metadata form for EACH file:
     * Category dropdown (load from /api/categories)
     * Description textarea (min 10 chars, required)
     * Tags chips input (optional)
   - Form validation
   - "Upload All" button (disabled if invalid)
   - Progress bar during upload
   - Remove file button
   - Clear all button
3. Features:
   - Load categories on mount
   - Create preview URLs with URL.createObjectURL()
   - Revoke URLs on remove/clear
   - Upload files sequentially with FormData
   - Show progress (X/Y files uploaded)
   - Alert on success
   - Clear files after upload

Validation:
- Category is required
- Description min 10 characters
- Disable upload button until all files valid

Test:
- Select multiple images
- Fill metadata for each
- Upload and verify success
- Check API calls in network tab

Report when complete with:
- Confirmation upload UI works
- Screenshot of upload interface
- Test with multiple files
- Any issues encountered
```

---

### Agent I - Media Browser

```
You are Agent I implementing the Media Management Server.

Task: Create media browsing interface with gallery and filtering

Prerequisites:
- Agent F complete (Media Query API)
- Agent G complete (Layout)

Location: /Users/sethkline/projects/media-management-server

Instructions:
1. Read IMPLEMENTATION_GUIDE.md TASK 2.3
2. Create pages/media/index.vue:
   - Filter bar with:
     * Category dropdown (load from /api/categories)
     * Start date calendar
     * Search input (debounced 500ms)
   - Loading state (spinner)
   - Empty state (no media found)
   - Grid gallery (2/4/6 columns responsive)
   - Thumbnail images with hover effect
   - Click to view detail modal
   - Pagination (PrimeVue Paginator)
3. Detail modal:
   - Full-size image (standard version)
   - Category, description
   - Tags as chips
   - Download button (opens urlOriginal)
   - Delete button (confirm, then DELETE /api/media/:id)
4. Features:
   - Load media on mount
   - Reload on filter change
   - Debounced search
   - Pagination handling
   - Responsive grid

Test:
- Browse media
- Filter by category
- Search
- View details
- Delete media
- Pagination

Report when complete with:
- Confirmation browser works
- Screenshot of gallery
- Test with filters
- Any issues encountered
```

---

## 🟣 Phase 3: Production Features

### Agent J - Authentication

```
You are Agent J implementing the Media Management Server.

Task: Add authentication and role-based access control

Prerequisites: All previous agents complete

Location: /Users/sethkline/projects/media-management-server

Instructions:
1. Read PRODUCTION_GUIDE.md Section 5
2. Install dependencies:
```bash
npm install next-auth@4 @auth/core bcrypt
```
3. Create server/utils/permissions.ts:
   - requireAuth(event) → gets session or throws 401
   - requireRole(event, allowedRoles) → checks role or throws 403
4. Update Prisma schema:
   - Add passwordHash field to User model
   - Run migration
5. Protect endpoints:
   - Upload API: requireRole(['uploader', 'admin'])
   - Delete API: requireRole(['admin'])
   - Bulk operations: requireRole(['admin'])
6. Create pages/login.vue:
   - Email and password fields
   - Login button
   - Call signIn() from next-auth
7. Create middleware/auth.global.ts:
   - Redirect to /login if not authenticated
   - Except for /login route itself

Test:
- Verify protected routes redirect
- Login works
- Role checks work

Report when complete with:
- Confirmation auth works
- Test with different roles
- Any issues encountered
```

---

### Agent K - Bulk Operations

```
You are Agent K implementing the Media Management Server.

Task: Create bulk edit and delete API endpoints

Prerequisites: Agent J complete (authentication)

Location: /Users/sethkline/projects/media-management-server

Instructions:
1. Read PRODUCTION_GUIDE.md Section 8
2. Create server/api/media/bulk-update.post.ts:
   - Accept: { mediaIds: string[], actions: { addTags?, removeTags?, categoryId? } }
   - Validate with Zod
   - Require admin role
   - Update all media in mediaIds
   - Handle tag creation/linking/deletion
   - Return success count
3. Create server/api/media/bulk-delete.post.ts:
   - Accept: { mediaIds: string[] }
   - Validate with Zod
   - Require admin role
   - Delete from S3 (all 3 versions per media)
   - Delete from database
   - Return deleted count

Protect both endpoints with:
```typescript
await requireRole(event, ['admin'])
```

Test with curl:
```bash
# Bulk update
curl -X POST http://localhost:3000/api/media/bulk-update \
  -H "Content-Type: application/json" \
  -d '{"mediaIds":["id1","id2"],"actions":{"addTags":["new-tag"]}}'

# Bulk delete
curl -X POST http://localhost:3000/api/media/bulk-delete \
  -H "Content-Type: application/json" \
  -d '{"mediaIds":["id1","id2"]}'
```

Report when complete with:
- Confirmation endpoints work
- Test results
- Any issues encountered
```

---

### Agent L - Monitoring & Logging

```
You are Agent L implementing the Media Management Server.

Task: Add structured logging and error tracking

Prerequisites: All previous agents complete

Location: /Users/sethkline/projects/media-management-server

Instructions:
1. Read PRODUCTION_GUIDE.md Section 7
2. Install dependencies:
```bash
npm install pino pino-pretty @sentry/node @sentry/nuxt
```
3. Create server/utils/logger.ts:
   - Export logger (pino instance)
   - Export logUpload(data) helper
   - Export logError(error, context) helper
4. Update server/api/upload.post.ts:
   - Import logger
   - Log successful uploads with logUpload()
   - Log errors with logError()
5. Configure Sentry in nuxt.config.ts:
   - Add @sentry/nuxt/module
   - Configure with DSN from env
6. Add logging to other critical endpoints:
   - Media delete
   - Bulk operations
   - Category operations

Environment variables needed:
```env
SENTRY_DSN="https://..."
LOG_LEVEL="info"
```

Test:
- Upload file and check logs
- Trigger error and check Sentry
- Verify log format

Report when complete with:
- Confirmation logging works
- Example log output
- Sentry integration verified
- Any issues encountered
```

---

## 📋 Usage Instructions

1. **Copy the relevant prompt** for the agent you want to start
2. **Paste into Claude Code or your AI agent interface**
3. **Wait for agent to complete** and report back
4. **Verify completion criteria** before starting dependent agents
5. **Move to next agent** based on dependency map

## 🔄 Agent Handoff Format

Each agent should report completion like this:

```
AGENT [LETTER] COMPLETE ✅

Task: [Task name]

Completed:
✅ [Item 1]
✅ [Item 2]
✅ [Item 3]

Files created:
- path/to/file1
- path/to/file2

Test results:
- [Test description and result]

Next agents can start:
- Agent X (depends on this)
- Agent Y (depends on this)

Issues encountered:
- None / [Description of issues]
```

## 📊 Progress Tracking

Use this checklist to track agent completion:

**Phase 0: Setup**
- [ ] Agent A - Project Init
- [ ] Agent B - Database Setup
- [ ] Agent C - S3 Utilities

**Phase 1: Backend**
- [ ] Agent D - Category API
- [ ] Agent E - Upload API
- [ ] Agent F - Media Query API

**Phase 2: Frontend**
- [ ] Agent G - Layout
- [ ] Agent H - Upload Interface
- [ ] Agent I - Media Browser

**Phase 3: Production**
- [ ] Agent J - Authentication
- [ ] Agent K - Bulk Operations
- [ ] Agent L - Monitoring

---

## 🚀 Quick Start

To begin implementation:

1. Copy **Agent A prompt** above
2. Start new Claude Code session or AI agent
3. Paste the prompt
4. Wait for completion
5. Verify npm run dev works
6. Move to Agent B

Ready to build! 🚀
