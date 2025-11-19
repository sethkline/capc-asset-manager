import { prisma } from '~/server/utils/prisma'
import { uploadToS3, generateUniqueFilename, generateS3Key } from '~/server/utils/s3'
import { processImageForUpload } from '~/server/utils/imageProcessor'
import { imageProcessingQueue } from '~/server/utils/uploadQueue'
import { z } from 'zod'

const uploadSchema = z.object({
  categoryId: z.string().uuid(),
  description: z.string().min(10, 'Description must be at least 10 characters'),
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

  // Validate file type
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(fileData.type || '')) {
    throw createError({
      statusCode: 415,
      message: 'Invalid file type. Allowed: JPG, PNG, WEBP'
    })
  }

  // Parse and validate metadata
  const metadata = JSON.parse(metadataItem.data.toString())
  const validation = uploadSchema.safeParse(metadata)

  if (!validation.success) {
    throw createError({
      statusCode: 400,
      message: validation.error.errors[0].message
    })
  }

  const validated = validation.data

  // Verify category exists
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

  // Add to processing queue to prevent server overload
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

  // Create media record in database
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

  // Return media with relations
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
