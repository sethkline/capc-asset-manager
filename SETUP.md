# Setup Instructions - Media Management Server

This directory now contains the basic starter files for the Media Management Server. Here's how to get it running:

## ✅ What's Been Created

### Configuration Files
- `package.json` - Dependencies and scripts
- `nuxt.config.ts` - Nuxt configuration with PrimeVue
- `tsconfig.json` - TypeScript configuration
- `.env.example` - Environment variables template
- `.gitignore` - Git ignore rules

### Database (Prisma)
- `prisma/schema.prisma` - Database schema (5 models)
- `prisma/seed.ts` - Seed data (4 categories, 1 admin user)

### Server Utilities
- `server/utils/prisma.ts` - Prisma client singleton
- `server/utils/s3.ts` - S3 upload/delete with unique filenames
- `server/utils/imageProcessor.ts` - Sharp image processing with EXIF rotation
- `server/utils/uploadQueue.ts` - Upload queue with concurrency control

### Frontend Structure
- `app.vue` - Root application component
- `components/` - Vue components directory
- `layouts/` - Layout components directory
- `pages/` - Page components directory
- `public/` - Static assets directory
- `server/api/` - API endpoints directory

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

This will install:
- Nuxt 3 framework
- PrimeVue UI components
- Prisma ORM
- AWS SDK for S3
- Sharp for image processing
- p-queue for upload queue
- Zod for validation
- And all TypeScript types

### 2. Set Up Environment Variables

Copy the example file:
```bash
cp .env.example .env
```

Then edit `.env` and fill in your credentials:

**Database (Neon.tech recommended):**
- See `DATABASE_SETUP.md` for detailed Neon setup
- Free tier: 0.5GB, auto-pause after 5 min
- Get connection string from Neon console

**AWS S3:**
- Create S3 bucket in AWS console
- Create IAM user with S3 access
- Add access key ID and secret key

**Optional CDN:**
- Set up CloudFront distribution pointing to S3
- Add CloudFront domain to CDN_URL

### 3. Initialize Database

```bash
# Run Prisma migrations
npm run db:migrate

# Generate Prisma client
npm run db:generate

# Seed initial data (4 categories + admin user)
npm run db:seed
```

This creates:
- ✅ Category table with 4 default categories
- ✅ Media table for file metadata
- ✅ Tag and MediaTag tables for tagging
- ✅ User table with 1 admin user

### 4. Start Development Server

```bash
npm run dev
```

Visit: `http://localhost:3000`

---

## 📁 Project Structure

```
media-management-server/
├── Documentation (guides)
│   ├── INDEX.md
│   ├── QUICK_START.md
│   ├── README.md (final user docs)
│   ├── PROJECT_OVERVIEW.md
│   ├── IMPLEMENTATION_GUIDE.md
│   ├── AI_AGENT_PROMPTS.md
│   ├── TASK_ASSIGNMENT_GUIDE.md
│   ├── DATABASE_SETUP.md
│   └── PRODUCTION_GUIDE.md
│
├── Starter Code (what you have now)
│   ├── package.json
│   ├── nuxt.config.ts
│   ├── tsconfig.json
│   ├── app.vue
│   ├── .env.example
│   ├── .gitignore
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── server/utils/
│       ├── prisma.ts
│       ├── s3.ts
│       ├── imageProcessor.ts
│       └── uploadQueue.ts
│
└── To Be Created (by AI agents or manually)
    ├── server/api/
    │   ├── categories/ (API endpoints)
    │   ├── media/ (API endpoints)
    │   └── upload.post.ts
    ├── layouts/
    │   └── default.vue
    ├── pages/
    │   ├── index.vue
    │   ├── upload.vue
    │   └── media/index.vue
    └── components/
        └── (various Vue components)
```

---

## 🔨 Next Steps

You have two options to continue:

### Option A: Use AI Agents (Recommended - Faster)

1. Open `AI_AGENT_PROMPTS.md`
2. Start with Phase 1 agents (backend is next):
   - **Agent D** - Category API endpoints
   - **Agent E** - Upload API endpoint
   - **Agent F** - Media query API endpoints
3. These can run in parallel!

### Option B: Manual Implementation

1. Follow `IMPLEMENTATION_GUIDE.md`
2. Continue from **Phase 1: Backend API**
3. Implement tasks sequentially:
   - TASK 1.1: Category API
   - TASK 1.2: Upload API
   - TASK 1.3: Media Query API

---

## 🧪 Test the Starter Setup

Verify everything works:

### 1. Check Database Connection

```bash
npx prisma studio
```

This opens Prisma Studio where you can:
- View all tables
- See the 4 seeded categories
- See the admin user

### 2. Test Prisma Client

Create a test file:

```typescript
// test-db.ts
import { prisma } from './server/utils/prisma'

async function test() {
  const categories = await prisma.category.findMany()
  console.log('Categories:', categories)
}

test()
```

Run it:
```bash
npx tsx test-db.ts
```

### 3. Verify S3 Utilities (Mock Test)

Create a test:

```typescript
// test-s3.ts
import { generateUniqueFilename, generateS3Key } from './server/utils/s3'

const filename = generateUniqueFilename('test.jpg', Buffer.from('test'))
console.log('Unique filename:', filename)

const key = generateS3Key('photos', filename, 'original')
console.log('S3 key:', key)
```

Run it:
```bash
npx tsx test-s3.ts
```

---

## 📚 Available Scripts

```bash
# Development
npm run dev              # Start dev server

# Database
npm run db:migrate       # Run Prisma migrations
npm run db:generate      # Generate Prisma client
npm run db:seed          # Seed initial data
npm run db:studio        # Open Prisma Studio

# Production
npm run build            # Build for production
npm run preview          # Preview production build
```

---

## 🔍 What's Working Now

✅ **Project structure** - All directories created
✅ **Dependencies** - All packages defined
✅ **Database schema** - Ready for migrations
✅ **Seed data** - 4 categories + admin user
✅ **Server utilities** - S3, image processing, queue
✅ **TypeScript** - Configured and ready
✅ **Nuxt config** - PrimeVue integrated

---

## ⚠️ What's NOT Working Yet

❌ **API endpoints** - Need to be created (Phase 1)
❌ **Frontend pages** - Need to be created (Phase 2)
❌ **Upload functionality** - Needs API + UI
❌ **Media browser** - Needs API + UI
❌ **Authentication** - Will be added in Phase 3

---

## 🎯 Immediate Next Steps

1. **Verify installation:**
   ```bash
   npm install
   ```

2. **Set up database:**
   - Follow `DATABASE_SETUP.md` to create Neon.tech database
   - Add connection string to `.env`
   - Run migrations and seed

3. **Start implementing:**
   - Option A: Use AI agents (see `AI_AGENT_PROMPTS.md`)
   - Option B: Follow manual guide (see `IMPLEMENTATION_GUIDE.md`)

---

## 💡 Tips

- **Neon.tech is free** - Perfect for this project
- **Use AI agents in parallel** - Much faster than sequential
- **Test frequently** - Each task has acceptance criteria
- **Follow the guides** - They're comprehensive and tested

---

## 🆘 Troubleshooting

### "Module not found" errors
```bash
npm install
npx prisma generate
```

### Database connection fails
- Check `DATABASE_URL` in `.env`
- Verify Neon.tech project is active
- Ensure `?sslmode=require` at end of connection string

### Prisma errors
```bash
npx prisma generate
npx prisma migrate reset
npm run db:seed
```

---

## 📞 Need Help?

- **Database setup:** See `DATABASE_SETUP.md`
- **Implementation:** See `IMPLEMENTATION_GUIDE.md`
- **AI agents:** See `AI_AGENT_PROMPTS.md`
- **Overview:** See `PROJECT_OVERVIEW.md`

---

You now have a solid foundation! The database schema is ready, server utilities are in place, and you're ready to build the API and UI.

Ready to continue? Open `AI_AGENT_PROMPTS.md` and start with Phase 1! 🚀
