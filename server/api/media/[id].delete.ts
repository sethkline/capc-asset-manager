import { prisma } from '~/server/utils/prisma'
import { deleteFromS3 } from '~/server/utils/s3'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({
      statusCode: 400,
      message: 'Media ID is required'
    })
  }

  // Get media record
  const media = await prisma.media.findUnique({
    where: { id }
  })

  if (!media) {
    throw createError({
      statusCode: 404,
      message: 'Media not found'
    })
  }

  // Delete from S3 (all 3 versions)
  await Promise.all([
    deleteFromS3(media.s3KeyOriginal),
    deleteFromS3(media.s3KeyStandard),
    deleteFromS3(media.s3KeyThumbnail)
  ])

  // Delete from database (cascade deletes tags)
  await prisma.media.delete({
    where: { id }
  })

  return { deleted: true }
})
