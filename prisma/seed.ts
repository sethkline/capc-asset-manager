import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create default categories
  const categories = [
    {
      name: 'photos',
      displayName: 'Photos',
      description: 'General photography and images',
      icon: '📷'
    },
    {
      name: 'videos',
      displayName: 'Videos',
      description: 'Video files and recordings',
      icon: '🎥'
    },
    {
      name: 'documents',
      displayName: 'Documents',
      description: 'Document files and PDFs',
      icon: '📄'
    },
    {
      name: 'graphics',
      displayName: 'Graphics',
      description: 'Design files and graphics',
      icon: '🎨'
    }
  ]

  for (const category of categories) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: {},
      create: category
    })
    console.log(`✓ Created category: ${category.displayName}`)
  }

  // Create default admin user
  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'admin'
    }
  })
  console.log('✓ Created admin user')

  console.log('\n✅ Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
