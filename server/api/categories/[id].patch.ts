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

  if (!id) {
    throw createError({
      statusCode: 400,
      message: 'Category ID is required'
    })
  }

  const body = await readBody(event)

  const validation = updateCategorySchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      message: validation.error.errors[0].message
    })
  }

  const validated = validation.data

  try {
    const category = await prisma.category.update({
      where: { id },
      data: validated
    })

    return category
  } catch (error) {
    throw createError({
      statusCode: 404,
      message: 'Category not found'
    })
  }
})
