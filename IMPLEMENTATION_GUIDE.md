# Media Management Server - Implementation Guide

## Overview

This guide provides detailed, step-by-step instructions for implementing a production-ready media management server.

**Technology Stack:**
- Nuxt 3 + PrimeVue + Prisma + PostgreSQL + AWS S3

---

## Phase 0: Project Initialization

### TASK 0.1: Create Repository and Initial Setup

**Objective:** Initialize Nuxt 3 project with PrimeVue and essential dependencies.

**Steps:**

1. Create new repository:
```bash
mkdir media-management-server
cd media-management-server
git init
```

2. Initialize Nuxt 3 project:
```bash
npx nuxi@latest init .
```

3. Install core dependencies:
```bash
npm install primevue primeicons
npm install @prisma/client
npm install -D prisma
npm install sharp
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
npm install zod
npm install p-queue pino pino-pretty
```

4. Configure `nuxt.config.ts`:
```typescript
export default defineNuxtConfig({
  modules: ['nuxt-primevue'],
  primevue: {
    options: {
      theme: 'lara-light-blue',
      ripple: true
    },
    components: {
      include: ['Button', 'FileUpload', 'DataTable', 'Dialog',
                'InputText', 'Dropdown', 'Calendar', 'Chip', 'Tag',
                'Card', 'Toast', 'ConfirmDialog', 'ProgressBar',
                'Galleria', 'Textarea', 'Checkbox', 'MultiSelect', 'Chips']
    }
  },
  css: [
    'primevue/resources/themes/lara-light-blue/theme.css',
    'primeicons/primeicons.css'
  ],
  runtimeConfig: {
    databaseUrl: process.env.DATABASE_URL,
    awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID,
    awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    awsRegion: process.env.AWS_REGION || 'us-east-1',
    awsS3Bucket: process.env.AWS_S3_BUCKET,
    maxFileSize: 10 * 1024 * 1024, // 10MB
    maxImageDimensions: 8000,
    public: {
      cdnUrl: process.env.CDN_URL || ''
    }
  }
})
```

5. Create `.env` file:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/media_db"
AWS_ACCESS_KEY_ID="your-key"
AWS_SECRET_ACCESS_KEY="your-secret"
AWS_REGION="us-east-1"
AWS_S3_BUCKET="media-storage"
CDN_URL="https://d1234567.cloudfront.net"
```

6. Create folder structure:
```
media-management-server/
├── components/
├── composables/
├── layouts/
├── pages/
├── server/
│   ├── api/
│   ├── utils/
│   └── prisma/
├── public/
└── assets/
```

7. Create `.gitignore`:
```
node_modules
.nuxt
.output
.env
dist
```

**Acceptance Criteria:**
- `npm run dev` starts successfully
- PrimeVue components are available
- Environment variables are configured

---

### TASK 0.2: Database Setup with Prisma

**Objective:** Create database schema and initialize Prisma ORM with Neon.tech.

**See DATABASE_SETUP.md for detailed Neon configuration**

**Steps:**

1. Initialize Prisma:
```bash
npx prisma init
```

2. Create `prisma/schema.prisma`:
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Category {
  id          String   @id @default(uuid())
  name        String   @unique
  displayName String
  description String?
  icon        String?
  archived    Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  media       Media[]

  @@index([name])
}

model Media {
  id              String   @id @default(uuid())
  filename        String
  originalName    String
  description     String
  uploadDate      DateTime @default(now())

  fileSize        Int
  mimeType        String
  width           Int
  height          Int
  orientation     String

  s3KeyOriginal   String
  s3KeyStandard   String
  s3KeyThumbnail  String

  urlOriginal     String
  urlStandard     String
  urlThumbnail    String

  categoryId      String
  category        Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  uploadedById    String?
  uploadedBy      User?    @relation(fields: [uploadedById], references: [id], onDelete: SetNull)

  tags            MediaTag[]

  @@index([categoryId])
  @@index([uploadDate])
}

model Tag {
  id      String     @id @default(uuid())
  name    String     @unique
  type    String     @default("custom")

  media   MediaTag[]

  @@index([name])
}

model MediaTag {
  mediaId String
  tagId   String

  media   Media @relation(fields: [mediaId], references: [id], onDelete: Cascade)
  tag     Tag   @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([mediaId, tagId])
}

model User {
  id           String   @id @default(uuid())
  email        String   @unique
  name         String
  passwordHash String?
  role         String   @default("uploader")
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  media        Media[]
}
```

3. Create `server/utils/prisma.ts`:
```typescript
import { PrismaClient } from '@prisma/client'

const prismaClientSingleton = () => {
  return new PrismaClient()
}

type PrismaClientSingleton = ReturnType<typeof prismaClientSingleton>

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClientSingleton | undefined
}

export const prisma = globalForPrisma.prisma ?? prismaClientSingleton()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

4. Create seed script `prisma/seed.ts`:
```typescript
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const categories = [
    { name: 'photos', displayName: 'Photos', description: 'General photos', icon: '📷' },
    { name: 'videos', displayName: 'Videos', description: 'Video files', icon: '🎥' },
    { name: 'documents', displayName: 'Documents', description: 'Document files', icon: '📄' },
    { name: 'graphics', displayName: 'Graphics', description: 'Design and graphics', icon: '🎨' },
  ]

  for (const category of categories) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: {},
      create: category
    })
  }

  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'admin'
    }
  })

  console.log('Database seeded successfully')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
```

5. Add to `package.json`:
```json
{
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

6. Run migrations:
```bash
npm install -D tsx
npx prisma migrate dev --name init
npx prisma generate
npx prisma db seed
```

**Acceptance Criteria:**
- Database schema created
- Prisma client generated
- Seed data populated
- Can query database with Prisma

---

### TASK 0.3: AWS S3 Setup and Utilities

**Objective:** Create S3 utilities for upload/delete operations.

**Steps:**

1. Create `server/utils/s3.ts`:
```typescript
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import crypto from 'crypto'

const config = useRuntimeConfig()

export const s3Client = new S3Client({
  region: config.awsRegion,
  credentials: {
    accessKeyId: config.awsAccessKeyId,
    secretAccessKey: config.awsSecretAccessKey
  }
})

export function generateUniqueFilename(originalFilename: string, buffer: Buffer): string {
  const ext = originalFilename.split('.').pop()?.toLowerCase() || 'jpg'
  const hash = crypto.createHash('sha256').update(buffer).digest('hex').substring(0, 16)
  const uuid = crypto.randomUUID().split('-')[0]
  const timestamp = Date.now()

  return `${timestamp}_${uuid}_${hash}.${ext}`
}

export function generateS3Key(
  category: string,
  filename: string,
  size: 'original' | 'standard' | 'thumbnail'
): string {
  const year = new Date().getFullYear()
  return `${category}/${year}/${size}/${filename}`
}

export async function uploadToS3(key: string, buffer: Buffer, contentType: string) {
  const command = new PutObjectCommand({
    Bucket: config.awsS3Bucket,
    Key: key,
    Body: buffer,
    ContentType: contentType,
    ACL: 'public-read'
  })

  await s3Client.send(command)

  const cdnUrl = config.public.cdnUrl
  if (cdnUrl) {
    return `${cdnUrl}/${key}`
  }
  return `https://${config.awsS3Bucket}.s3.${config.awsRegion}.amazonaws.com/${key}`
}

export async function deleteFromS3(key: string) {
  const command = new DeleteObjectCommand({
    Bucket: config.awsS3Bucket,
    Key: key
  })

  await s3Client.send(command)
}
```

2. Create `server/utils/imageProcessor.ts`:
```typescript
import sharp from 'sharp'

export interface ProcessedImage {
  buffer: Buffer
  width: number
  height: number
  format: string
  size: number
}

export async function resizeImage(
  buffer: Buffer,
  targetWidth: number,
  targetHeight: number,
  fit: 'cover' | 'contain' | 'fill' = 'cover'
): Promise<ProcessedImage> {
  const processed = await sharp(buffer)
    .resize(targetWidth, targetHeight, { fit })
    .withMetadata(false)
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer({ resolveWithObject: true })

  return {
    buffer: processed.data,
    width: processed.info.width,
    height: processed.info.height,
    format: processed.info.format,
    size: processed.info.size
  }
}

export async function getImageMetadata(buffer: Buffer) {
  const metadata = await sharp(buffer).metadata()
  return {
    width: metadata.width || 0,
    height: metadata.height || 0,
    format: metadata.format || 'unknown',
    orientation: (metadata.width || 0) > (metadata.height || 0) ? 'landscape' : 'portrait',
    size: buffer.length
  }
}

export async function processImageForUpload(originalBuffer: Buffer) {
  const rotatedBuffer = await sharp(originalBuffer).rotate().toBuffer()
  const metadata = await getImageMetadata(rotatedBuffer)

  const standard = await resizeImage(rotatedBuffer, 1920, 1080, 'contain')
  const thumbnail = await resizeImage(rotatedBuffer, 400, 300, 'cover')

  return {
    original: {
      buffer: rotatedBuffer,
      metadata
    },
    standard,
    thumbnail
  }
}
```

3. Create `server/utils/uploadQueue.ts`:
```typescript
import PQueue from 'p-queue'

export const imageProcessingQueue = new PQueue({ concurrency: 3 })

export function getQueueStats() {
  return {
    pending: imageProcessingQueue.pending,
    size: imageProcessingQueue.size,
    isPaused: imageProcessingQueue.isPaused
  }
}
```

**Acceptance Criteria:**
- S3 utility functions created
- Image processing functions working
- Upload queue configured
- Unique filename generation implemented

---

## Phase 1: Backend API

### TASK 1.1: Category API Endpoints

**File: `server/api/categories/index.get.ts`**
```typescript
import { prisma } from '~/server/utils/prisma'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const includeArchived = query.archived === 'true'

  const categories = await prisma.category.findMany({
    where: includeArchived ? {} : { archived: false },
    include: {
      _count: {
        select: { media: true }
      }
    },
    orderBy: { displayName: 'asc' }
  })

  return categories
})
```

**File: `server/api/categories/index.post.ts`**
```typescript
import { prisma } from '~/server/utils/prisma'
import { z } from 'zod'

const createCategorySchema = z.object({
  name: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/),
  displayName: z.string().min(1).max(100),
  description: z.string().optional(),
  icon: z.string().optional()
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const validated = createCategorySchema.parse(body)

  const existing = await prisma.category.findUnique({
    where: { name: validated.name }
  })

  if (existing) {
    throw createError({
      statusCode: 400,
      message: 'Category with this name already exists'
    })
  }

  const category = await prisma.category.create({
    data: validated
  })

  return category
})
```

**File: `server/api/categories/[id].patch.ts`**
```typescript
import { prisma } from '~/server/utils/prisma'
import { z } from 'zod'

const updateCategorySchema = z.object({
  displayName: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
  archived: z.boolean().optional()
})

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)
  const validated = updateCategorySchema.parse(body)

  const category = await prisma.category.update({
    where: { id },
    data: validated
  })

  return category
})
```

**File: `server/api/categories/[id].delete.ts`**
```typescript
import { prisma } from '~/server/utils/prisma'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')

  const mediaCount = await prisma.media.count({
    where: { categoryId: id }
  })

  if (mediaCount > 0) {
    const category = await prisma.category.update({
      where: { id },
      data: { archived: true }
    })
    return { archived: true, category }
  }

  await prisma.category.delete({
    where: { id }
  })

  return { deleted: true }
})
```

---

### TASK 1.2: Upload API with Queue

**File: `server/api/upload.post.ts`**
```typescript
import { prisma } from '~/server/utils/prisma'
import { uploadToS3, generateUniqueFilename, generateS3Key } from '~/server/utils/s3'
import { processImageForUpload } from '~/server/utils/imageProcessor'
import { imageProcessingQueue } from '~/server/utils/uploadQueue'
import { z } from 'zod'

const uploadSchema = z.object({
  categoryId: z.string().uuid(),
  description: z.string().min(10),
  tags: z.array(z.string()).default([]),
  uploadedById: z.string().uuid().optional()
})

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const formData = await readMultipartFormData(event)

  if (!formData) {
    throw createError({
      statusCode: 400,
      message: 'No form data provided'
    })
  }

  const fileData = formData.find(item => item.name === 'file')
  const metadataItem = formData.find(item => item.name === 'metadata')

  if (!fileData || !metadataItem) {
    throw createError({
      statusCode: 400,
      message: 'Missing file or metadata'
    })
  }

  // Validate file size
  if (fileData.data.length > config.maxFileSize) {
    throw createError({
      statusCode: 413,
      message: `File too large. Maximum size: ${config.maxFileSize / 1024 / 1024}MB`
    })
  }

  const metadata = JSON.parse(metadataItem.data.toString())
  const validated = uploadSchema.parse(metadata)

  const category = await prisma.category.findUnique({
    where: { id: validated.categoryId }
  })

  if (!category) {
    throw createError({
      statusCode: 404,
      message: 'Category not found'
    })
  }

  const originalBuffer = fileData.data
  const uniqueFilename = generateUniqueFilename(fileData.filename || 'upload.jpg', originalBuffer)

  const result = await imageProcessingQueue.add(async () => {
    const processed = await processImageForUpload(originalBuffer)

    const s3KeyOriginal = generateS3Key(category.name, uniqueFilename, 'original')
    const s3KeyStandard = generateS3Key(category.name, uniqueFilename, 'standard')
    const s3KeyThumbnail = generateS3Key(category.name, uniqueFilename, 'thumbnail')

    const [urlOriginal, urlStandard, urlThumbnail] = await Promise.all([
      uploadToS3(s3KeyOriginal, processed.original.buffer, 'image/jpeg'),
      uploadToS3(s3KeyStandard, processed.standard.buffer, 'image/jpeg'),
      uploadToS3(s3KeyThumbnail, processed.thumbnail.buffer, 'image/jpeg')
    ])

    return {
      urlOriginal,
      urlStandard,
      urlThumbnail,
      s3KeyOriginal,
      s3KeyStandard,
      s3KeyThumbnail,
      metadata: processed.original.metadata
    }
  })

  const media = await prisma.media.create({
    data: {
      filename: uniqueFilename,
      originalName: fileData.filename || 'unknown',
      description: validated.description,
      uploadDate: new Date(),
      fileSize: originalBuffer.length,
      mimeType: 'image/jpeg',
      width: result.metadata.width,
      height: result.metadata.height,
      orientation: result.metadata.orientation,
      s3KeyOriginal: result.s3KeyOriginal,
      s3KeyStandard: result.s3KeyStandard,
      s3KeyThumbnail: result.s3KeyThumbnail,
      urlOriginal: result.urlOriginal,
      urlStandard: result.urlStandard,
      urlThumbnail: result.urlThumbnail,
      categoryId: validated.categoryId,
      uploadedById: validated.uploadedById
    }
  })

  // Create/link tags
  if (validated.tags.length > 0) {
    for (const tagName of validated.tags) {
      let tag = await prisma.tag.findFirst({
        where: { name: { equals: tagName, mode: 'insensitive' } }
      })

      if (!tag) {
        tag = await prisma.tag.create({
          data: { name: tagName, type: 'custom' }
        })
      }

      await prisma.mediaTag.create({
        data: {
          mediaId: media.id,
          tagId: tag.id
        }
      })
    }
  }

  const mediaWithRelations = await prisma.media.findUnique({
    where: { id: media.id },
    include: {
      category: true,
      tags: {
        include: { tag: true }
      }
    }
  })

  return mediaWithRelations
})
```

**File: `server/api/upload/queue-status.get.ts`**
```typescript
import { getQueueStats } from '~/server/utils/uploadQueue'

export default defineEventHandler(async (event) => {
  return getQueueStats()
})
```

---

### TASK 1.3: Media Query API

**File: `server/api/media/index.get.ts`**
```typescript
import { prisma } from '~/server/utils/prisma'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)

  const page = parseInt(query.page as string) || 1
  const limit = parseInt(query.limit as string) || 50
  const skip = (page - 1) * limit

  const where: any = {}

  if (query.categoryId) {
    where.categoryId = query.categoryId
  }

  if (query.startDate || query.endDate) {
    where.uploadDate = {}
    if (query.startDate) where.uploadDate.gte = new Date(query.startDate as string)
    if (query.endDate) where.uploadDate.lte = new Date(query.endDate as string)
  }

  if (query.search) {
    where.description = {
      contains: query.search as string,
      mode: 'insensitive'
    }
  }

  if (query.tags) {
    const tagNames = (query.tags as string).split(',')
    where.tags = {
      some: {
        tag: {
          name: {
            in: tagNames
          }
        }
      }
    }
  }

  const [media, total] = await Promise.all([
    prisma.media.findMany({
      where,
      include: {
        category: true,
        tags: {
          include: { tag: true }
        }
      },
      orderBy: { uploadDate: 'desc' },
      skip,
      take: limit
    }),
    prisma.media.count({ where })
  ])

  return {
    media,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  }
})
```

**File: `server/api/media/[id].delete.ts`**
```typescript
import { prisma } from '~/server/utils/prisma'
import { deleteFromS3 } from '~/server/utils/s3'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')

  const media = await prisma.media.findUnique({
    where: { id }
  })

  if (!media) {
    throw createError({
      statusCode: 404,
      message: 'Media not found'
    })
  }

  await Promise.all([
    deleteFromS3(media.s3KeyOriginal),
    deleteFromS3(media.s3KeyStandard),
    deleteFromS3(media.s3KeyThumbnail)
  ])

  await prisma.media.delete({
    where: { id }
  })

  return { deleted: true }
})
```

---

## Phase 2: Frontend

### TASK 2.1: Layout and Navigation

**File: `layouts/default.vue`**
```vue
<template>
  <div class="min-h-screen bg-gray-50">
    <header class="bg-white shadow-sm border-b">
      <div class="px-8 py-4 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <i class="pi pi-images text-3xl text-primary"></i>
          <h1 class="text-2xl font-bold text-gray-800">Media Manager</h1>
        </div>
      </div>
    </header>

    <div class="flex">
      <aside class="w-64 bg-white border-r p-4 h-screen sticky top-0">
        <nav class="space-y-2">
          <NuxtLink
            v-for="item in menuItems"
            :key="item.path"
            :to="item.path"
            class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-100 transition-colors"
            active-class="bg-primary-50 text-primary-600 font-semibold"
          >
            <i :class="item.icon" class="text-lg"></i>
            <span>{{ item.label }}</span>
          </NuxtLink>
        </nav>
      </aside>

      <main class="flex-1 p-8">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
const menuItems = [
  { path: '/', label: 'Dashboard', icon: 'pi pi-home' },
  { path: '/upload', label: 'Upload Media', icon: 'pi pi-upload' },
  { path: '/media', label: 'Browse Media', icon: 'pi pi-images' },
  { path: '/categories', label: 'Categories', icon: 'pi pi-folder' }
]
</script>
```

---

### TASK 2.2: Upload Page

**File: `pages/upload.vue`**
```vue
<template>
  <div>
    <h2 class="text-3xl font-bold mb-6">Upload Media</h2>

    <Card>
      <template #content>
        <div v-if="files.length === 0" class="text-center py-12">
          <FileUpload
            name="files"
            :multiple="true"
            accept="image/*"
            :maxFileSize="10000000"
            @select="onFileSelect"
            :auto="false"
            customUpload
          >
            <template #empty>
              <div class="flex flex-col items-center">
                <i class="pi pi-cloud-upload text-6xl text-gray-400 mb-4"></i>
                <p class="text-xl mb-2">Drag and drop images here</p>
                <p class="text-gray-500">or click to browse (max 10MB per file)</p>
              </div>
            </template>
          </FileUpload>
        </div>

        <div v-else class="space-y-6">
          <div v-for="(file, index) in files" :key="index" class="border rounded-lg p-4">
            <div class="flex gap-4">
              <div class="w-48 h-48 flex-shrink-0">
                <img :src="file.preview" class="w-full h-full object-cover rounded" />
              </div>

              <div class="flex-1 space-y-3">
                <div>
                  <label class="block text-sm font-medium mb-1">Category *</label>
                  <Dropdown
                    v-model="file.metadata.categoryId"
                    :options="categories"
                    optionLabel="displayName"
                    optionValue="id"
                    placeholder="Select category"
                    class="w-full"
                  />
                </div>

                <div>
                  <label class="block text-sm font-medium mb-1">Description * (min 10 chars)</label>
                  <Textarea
                    v-model="file.metadata.description"
                    rows="3"
                    class="w-full"
                    placeholder="Describe this media..."
                  />
                </div>

                <div>
                  <label class="block text-sm font-medium mb-1">Tags</label>
                  <Chips
                    v-model="file.metadata.tags"
                    placeholder="Add tags (press Enter)"
                    class="w-full"
                  />
                </div>

                <div class="flex justify-end">
                  <Button
                    icon="pi pi-times"
                    label="Remove"
                    text
                    severity="danger"
                    @click="removeFile(index)"
                  />
                </div>
              </div>
            </div>
          </div>

          <div class="flex justify-between items-center pt-4 border-t">
            <Button label="Clear All" icon="pi pi-times" text @click="clearFiles" />
            <div class="flex gap-3">
              <Button
                label="Upload All"
                icon="pi pi-upload"
                @click="uploadAll"
                :loading="uploading"
                :disabled="!isValid"
              />
            </div>
          </div>

          <div v-if="uploading" class="space-y-2">
            <p class="text-sm text-gray-600">Uploading {{ currentUpload }}/{{ files.length }}</p>
            <ProgressBar :value="uploadProgress" />
          </div>
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup lang="ts">
const categories = ref([])
const files = ref([])
const uploading = ref(false)
const currentUpload = ref(0)
const uploadProgress = ref(0)

async function loadCategories() {
  categories.value = await $fetch('/api/categories')
}

function onFileSelect(event: any) {
  const selectedFiles = event.files

  for (const file of selectedFiles) {
    const preview = URL.createObjectURL(file)

    files.value.push({
      file,
      preview,
      metadata: {
        categoryId: null,
        description: '',
        tags: []
      }
    })
  }
}

function removeFile(index: number) {
  URL.revokeObjectURL(files.value[index].preview)
  files.value.splice(index, 1)
}

function clearFiles() {
  files.value.forEach(f => URL.revokeObjectURL(f.preview))
  files.value = []
}

const isValid = computed(() => {
  return files.value.every(f =>
    f.metadata.categoryId &&
    f.metadata.description.length >= 10
  )
})

async function uploadAll() {
  if (!isValid.value) {
    alert('Please fill all required fields')
    return
  }

  uploading.value = true
  currentUpload.value = 0

  for (let i = 0; i < files.value.length; i++) {
    const fileData = files.value[i]
    currentUpload.value = i + 1
    uploadProgress.value = Math.round((i / files.value.length) * 100)

    try {
      const formData = new FormData()
      formData.append('file', fileData.file)
      formData.append('metadata', JSON.stringify(fileData.metadata))

      await $fetch('/api/upload', {
        method: 'POST',
        body: formData
      })
    } catch (error) {
      console.error('Upload failed:', error)
      alert(`Failed to upload ${fileData.file.name}`)
    }
  }

  uploadProgress.value = 100
  uploading.value = false

  alert('All files uploaded successfully!')
  clearFiles()
}

onMounted(() => {
  loadCategories()
})
</script>
```

---

### TASK 2.3: Media Browser

**File: `pages/media/index.vue`**
```vue
<template>
  <div>
    <h2 class="text-3xl font-bold mb-6">Browse Media</h2>

    <Card class="mb-6">
      <template #content>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label class="block text-sm font-medium mb-2">Category</label>
            <Dropdown
              v-model="filters.categoryId"
              :options="categories"
              optionLabel="displayName"
              optionValue="id"
              placeholder="All categories"
              class="w-full"
              showClear
              @change="loadMedia"
            />
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">Start Date</label>
            <Calendar v-model="filters.startDate" dateFormat="yy-mm-dd" class="w-full" @date-select="loadMedia" />
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">Search</label>
            <InputText
              v-model="filters.search"
              placeholder="Search descriptions..."
              class="w-full"
              @input="debounceSearch"
            />
          </div>
        </div>
      </template>
    </Card>

    <div v-if="loading" class="text-center py-12">
      <i class="pi pi-spin pi-spinner text-4xl text-gray-400"></i>
    </div>

    <div v-else-if="media.length === 0" class="text-center py-12">
      <i class="pi pi-images text-6xl text-gray-300 mb-4"></i>
      <p class="text-xl text-gray-500">No media found</p>
    </div>

    <div v-else>
      <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
        <div
          v-for="item in media"
          :key="item.id"
          class="relative group cursor-pointer"
          @click="viewMedia(item)"
        >
          <img
            :src="item.urlThumbnail"
            :alt="item.description"
            class="w-full h-48 object-cover rounded-lg"
          />
          <div class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all rounded-lg flex items-center justify-center">
            <i class="pi pi-eye text-white text-2xl opacity-0 group-hover:opacity-100 transition-opacity"></i>
          </div>
        </div>
      </div>

      <Paginator
        :rows="pagination.limit"
        :totalRecords="pagination.total"
        :first="(pagination.page - 1) * pagination.limit"
        @page="onPageChange"
      />
    </div>

    <Dialog v-model:visible="showDetail" :modal="true" :style="{ width: '800px' }">
      <template #header>
        <span class="font-semibold">Media Details</span>
      </template>

      <div v-if="selectedMedia" class="space-y-4">
        <img :src="selectedMedia.urlStandard" class="w-full rounded-lg" />

        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p class="font-semibold text-gray-600">Category</p>
            <p>{{ selectedMedia.category.displayName }}</p>
          </div>
          <div class="col-span-2">
            <p class="font-semibold text-gray-600">Description</p>
            <p>{{ selectedMedia.description }}</p>
          </div>
        </div>

        <div class="flex gap-2">
          <Button label="Download" icon="pi pi-download" outlined @click="downloadMedia" />
          <Button label="Delete" icon="pi pi-trash" severity="danger" outlined @click="confirmDelete" />
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
const categories = ref([])
const media = ref([])
const loading = ref(false)
const showDetail = ref(false)
const selectedMedia = ref(null)

const filters = ref({
  categoryId: null,
  startDate: null,
  search: ''
})

const pagination = ref({
  page: 1,
  limit: 24,
  total: 0,
  totalPages: 0
})

async function loadCategories() {
  categories.value = await $fetch('/api/categories')
}

async function loadMedia() {
  loading.value = true
  try {
    const params: any = {
      page: pagination.value.page,
      limit: pagination.value.limit
    }

    if (filters.value.categoryId) params.categoryId = filters.value.categoryId
    if (filters.value.startDate) params.startDate = filters.value.startDate.toISOString()
    if (filters.value.search) params.search = filters.value.search

    const response = await $fetch('/api/media', { params })
    media.value = response.media
    pagination.value = response.pagination
  } catch (error) {
    console.error('Failed to load media:', error)
  } finally {
    loading.value = false
  }
}

let searchTimeout: any
function debounceSearch() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    loadMedia()
  }, 500)
}

function onPageChange(event: any) {
  pagination.value.page = event.page + 1
  loadMedia()
}

function viewMedia(item: any) {
  selectedMedia.value = item
  showDetail.value = true
}

function downloadMedia() {
  window.open(selectedMedia.value.urlOriginal, '_blank')
}

async function confirmDelete() {
  if (confirm('Are you sure you want to delete this media?')) {
    await $fetch(`/api/media/${selectedMedia.value.id}`, { method: 'DELETE' })
    showDetail.value = false
    loadMedia()
  }
}

onMounted(() => {
  loadCategories()
  loadMedia()
})
</script>
```

---

## Deployment

See `PRODUCTION_GUIDE.md` for production hardening and deployment instructions.

## Testing Checklist

- [ ] Upload single image
- [ ] Upload multiple images (bulk)
- [ ] Browse and filter media
- [ ] Search media by description
- [ ] View media details
- [ ] Delete media (verify S3 cleanup)
- [ ] Create/edit/delete category

Ready to implement! Start with Phase 0, Task 0.1.
