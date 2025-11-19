import { prisma } from '~/server/utils/prisma'
import { z } from 'zod'

const createCategorySchema = z.object({
  name: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/, 'Name must be lowercase alphanumeric with dashes'),
  displayName: z.string().min(1).max(100),
  description: z.string().optional(),
  icon: z.string().optional()
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  const validation = createCategorySchema.safeParse(body)
  if (!validation.success) {
    throw createError({
      statusCode: 400,
      message: validation.error.errors[0].message
    })
  }

  const validated = validation.data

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
