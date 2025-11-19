import { prisma } from '~/server/utils/prisma'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)

  const page = parseInt(query.page as string) || 1
  const limit = parseInt(query.limit as string) || 50
  const skip = (page - 1) * limit

  const where: any = {}

  // Filter by category
  if (query.categoryId) {
    where.categoryId = query.categoryId
  }

  // Filter by date range
  if (query.startDate || query.endDate) {
    where.uploadDate = {}
    if (query.startDate) where.uploadDate.gte = new Date(query.startDate as string)
    if (query.endDate) where.uploadDate.lte = new Date(query.endDate as string)
  }

  // Search in description
  if (query.search) {
    where.description = {
      contains: query.search as string,
      mode: 'insensitive'
    }
  }

  // Filter by tags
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

  // Execute query with pagination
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
