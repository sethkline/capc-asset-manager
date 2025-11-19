# Media Management Server - Production Hardening Guide

## Overview

This guide addresses critical production issues that must be implemented before real-world use. These fixes prevent file collisions, server crashes, and data loss.

**Status:** REQUIRED before production use
**Priority:** HIGH - Implement before first bulk upload

---

## Critical Fixes (Implement Immediately)

### 1. File Naming Collisions & Deduplication

**Problem:** Multiple users upload `IMG_1234.JPG` → overwrites in S3.

**Solution:** Already implemented in IMPLEMENTATION_GUIDE.md
- UUID + Content hash + Timestamp
- Format: `{timestamp}_{uuid}_{hash}.{ext}`
- No overwrites possible
- Content-based deduplication

### 2. EXIF Rotation Handling

**Problem:** Portrait photos upload sideways (common mobile issue).

**Solution:** Already implemented in `imageProcessor.ts`
```typescript
const rotatedBuffer = await sharp(originalBuffer).rotate().toBuffer()
```
- Automatically rotates based on EXIF orientation
- Strips EXIF data for privacy

### 3. Concurrency Control & Upload Queue

**Problem:** Bulk uploading 200 images simultaneously crashes server.

**Solution:** Already implemented with `p-queue`
- Maximum 3 concurrent Sharp operations
- Queue status endpoint available
- Prevents memory overload

### 4. Upload Size Limits & Validation

**Problem:** Users upload 25MB files → memory crash.

**Solution:** Already implemented in `nuxt.config.ts`
- 10MB file size limit
- File type validation (JPG, PNG, WEBP)
- Max dimensions: 8000px

---

## Important Fixes (Before Launch)

### 5. Role-Based Access Control (RBAC)

**Install:**
```bash
npm install next-auth@4 @auth/core bcrypt
```

**Add authentication:**

**File: `server/utils/permissions.ts`**
```typescript
import { getServerSession } from '#auth'

export async function requireAuth(event: any) {
  const session = await getServerSession(event)
  if (!session || !session.user) {
    throw createError({ statusCode: 401, message: 'Unauthorized' })
  }
  return session.user
}

export async function requireRole(event: any, allowedRoles: string[]) {
  const user = await requireAuth(event)
  if (!allowedRoles.includes(user.role)) {
    throw createError({ statusCode: 403, message: 'Forbidden' })
  }
  return user
}
```

**Protect upload endpoint:**
```typescript
// server/api/upload.post.ts
export default defineEventHandler(async (event) => {
  const user = await requireRole(event, ['uploader', 'admin'])
  // ... rest of upload logic
})
```

**Protect delete endpoint:**
```typescript
// server/api/media/[id].delete.ts
export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  // ... delete logic
})
```

### 6. Backup & Disaster Recovery

**File: `server/api/admin/backup-system.post.ts`**
```typescript
import { prisma } from '~/server/utils/prisma'
import { uploadToS3 } from '~/server/utils/s3'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])

  const timestamp = Date.now()
  const backupKey = `backups/system-backup-${timestamp}`

  // Export database
  const dbUrl = process.env.DATABASE_URL
  const { stdout: dbDump } = await execAsync(`pg_dump ${dbUrl}`)

  await uploadToS3(
    `${backupKey}/database.sql`,
    Buffer.from(dbDump),
    'text/plain'
  )

  // Export metadata as JSON
  const [categories, media, tags] = await Promise.all([
    prisma.category.findMany(),
    prisma.media.findMany({ include: { tags: true } }),
    prisma.tag.findMany()
  ])

  const manifest = {
    timestamp: new Date().toISOString(),
    version: '1.0',
    counts: {
      categories: categories.length,
      media: media.length,
      tags: tags.length
    },
    data: { categories, media, tags }
  }

  await uploadToS3(
    `${backupKey}/manifest.json`,
    Buffer.from(JSON.stringify(manifest, null, 2)),
    'application/json'
  )

  return {
    backupKey,
    timestamp: new Date().toISOString(),
    counts: manifest.counts
  }
})
```

**Scheduled backup (Vercel Cron):**

**File: `vercel.json`**
```json
{
  "crons": [{
    "path": "/api/cron/daily-backup",
    "schedule": "0 2 * * *"
  }]
}
```

### 7. Monitoring & Logging

**Install:**
```bash
npm install pino pino-pretty @sentry/node @sentry/nuxt
```

**File: `server/utils/logger.ts`**
```typescript
import pino from 'pino'

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true
    }
  }
})

export function logUpload(data: any) {
  logger.info({ type: 'upload', ...data }, 'Media uploaded')
}

export function logError(error: Error, context?: any) {
  logger.error({ err: error, ...context }, 'Error occurred')
}
```

**Add Sentry:**

**File: `nuxt.config.ts`**
```typescript
export default defineNuxtConfig({
  modules: ['@sentry/nuxt/module'],
  sentry: {
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV
  }
})
```

### 8. Bulk Operations UI

**File: `server/api/media/bulk-update.post.ts`**
```typescript
import { prisma } from '~/server/utils/prisma'
import { z } from 'zod'

const bulkUpdateSchema = z.object({
  mediaIds: z.array(z.string().uuid()),
  actions: z.object({
    addTags: z.array(z.string()).optional(),
    removeTags: z.array(z.string().uuid()).optional(),
    categoryId: z.string().uuid().optional()
  })
})

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  const body = await readBody(event)
  const validated = bulkUpdateSchema.parse(body)

  const { mediaIds, actions } = validated

  // Update basic fields
  const updateData: any = {}
  if (actions.categoryId) updateData.categoryId = actions.categoryId

  if (Object.keys(updateData).length > 0) {
    await prisma.media.updateMany({
      where: { id: { in: mediaIds } },
      data: updateData
    })
  }

  // Add tags
  if (actions.addTags && actions.addTags.length > 0) {
    for (const mediaId of mediaIds) {
      for (const tagName of actions.addTags) {
        let tag = await prisma.tag.findFirst({
          where: { name: { equals: tagName, mode: 'insensitive' } }
        })

        if (!tag) {
          tag = await prisma.tag.create({
            data: { name: tagName, type: 'custom' }
          })
        }

        await prisma.mediaTag.upsert({
          where: {
            mediaId_tagId: { mediaId, tagId: tag.id }
          },
          update: {},
          create: { mediaId, tagId: tag.id }
        })
      }
    }
  }

  // Remove tags
  if (actions.removeTags && actions.removeTags.length > 0) {
    await prisma.mediaTag.deleteMany({
      where: {
        mediaId: { in: mediaIds },
        tagId: { in: actions.removeTags }
      }
    })
  }

  return { success: true, updated: mediaIds.length }
})
```

**File: `server/api/media/bulk-delete.post.ts`**
```typescript
import { prisma } from '~/server/utils/prisma'
import { deleteFromS3 } from '~/server/utils/s3'
import { z } from 'zod'

const bulkDeleteSchema = z.object({
  mediaIds: z.array(z.string().uuid())
})

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  const body = await readBody(event)
  const validated = bulkDeleteSchema.parse(body)

  const mediaList = await prisma.media.findMany({
    where: { id: { in: validated.mediaIds } }
  })

  await Promise.all(
    mediaList.flatMap(media => [
      deleteFromS3(media.s3KeyOriginal),
      deleteFromS3(media.s3KeyStandard),
      deleteFromS3(media.s3KeyThumbnail)
    ])
  )

  await prisma.media.deleteMany({
    where: { id: { in: validated.mediaIds } }
  })

  return { success: true, deleted: mediaList.length }
})
```

---

## Implementation Checklist

### Critical (Do Before ANY Production Use):
- [x] Add UUID + hash to filenames (collision prevention)
- [x] Add EXIF rotation to Sharp processing
- [x] Implement upload queue with concurrency limits
- [x] Add file size and type validation
- [ ] Build bulk edit UI with tag/category operations
- [ ] Implement authentication (NextAuth)
- [ ] Add role-based permissions (admin/uploader/viewer)
- [ ] Set up automated daily backups to S3
- [ ] Add structured logging

### Important (Do Before Large-Scale Use):
- [ ] Add monitoring/error tracking (Sentry)
- [ ] Test queue under load (200+ concurrent uploads)
- [ ] Add admin backup/restore UI
- [ ] Document disaster recovery procedures

### Nice to Have (Future):
- [ ] Video support
- [ ] CloudFront invalidation automation
- [ ] Advanced analytics dashboard
- [ ] Duplicate detection by visual similarity

---

## Priority Order

**Week 1 (Before testing):**
1. Verify filename collision fix works
2. Test EXIF rotation with real photos
3. Test upload validation
4. Test upload queue with 50 images

**Week 2 (Before volunteer access):**
5. Implement bulk operations API
6. Add authentication + RBAC
7. Add logging

**Week 3 (Before production):**
8. Set up automated backups
9. Add error monitoring
10. Load test with 200 images

---

## Testing Protocol

### Load Test:
```bash
# Upload 50 images simultaneously
for i in {1..50}; do
  curl -X POST http://localhost:3000/api/upload \
    -F "file=@test-image-$i.jpg" \
    -F 'metadata={"categoryId":"xxx","description":"Test upload","tags":[]}' &
done
wait
```

### Expected Results:
- Queue processes 3 at a time
- No memory errors
- No filename collisions
- All photos correctly rotated
- Upload completes in <5 minutes for 50 images

---

## Deployment

**Environment Variables for Production:**
```env
DATABASE_URL="postgresql://..."
AWS_ACCESS_KEY_ID="..."
AWS_SECRET_ACCESS_KEY="..."
AWS_REGION="us-east-1"
AWS_S3_BUCKET="..."
CDN_URL="https://..."
SENTRY_DSN="..."
AUTH_SECRET="..."
CRON_SECRET="..."
```

**Deploy to Vercel:**
1. Push code to GitHub
2. Connect to Vercel
3. Add environment variables
4. Enable Vercel Cron
5. Deploy

This guide transforms the implementation from "demo-ready" to "production-hardened".
