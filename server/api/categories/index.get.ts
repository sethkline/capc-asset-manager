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
