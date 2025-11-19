import { prisma } from '~/server/utils/prisma'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({
      statusCode: 400,
      message: 'Category ID is required'
    })
  }

  // Check if category exists
  const category = await prisma.category.findUnique({
    where: { id }
  })

  if (!category) {
    throw createError({
      statusCode: 404,
      message: 'Category not found'
    })
  }

  // Check if category has media
  const mediaCount = await prisma.media.count({
    where: { categoryId: id }
  })

  if (mediaCount > 0) {
    // Archive instead of delete if it has media
    const archivedCategory = await prisma.category.update({
      where: { id },
      data: { archived: true }
    })
    return { archived: true, category: archivedCategory }
  }

  // Delete if no media
  await prisma.category.delete({
    where: { id }
  })

  return { deleted: true }
})
