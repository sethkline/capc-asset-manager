# Environment Variables Setup Guide

## Quick Start

I've created a `.env` file with demo values. Here's what you need to update:

---

## ✅ Step 1: Database (REQUIRED)

You mentioned you have a database connection string. Update this line in `.env`:

```env
DATABASE_URL="postgresql://neondb_owner:npg_X6PFlJBV2pDr@ep-purple-morning-a4ivuk3b-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
```


**Important:** Make sure it includes `?sslmode=require` at the end!

---

## ⚠️ Step 2: AWS S3 (REQUIRED for uploads)

### Option A: Use Real AWS S3 (Recommended)

1. **Create S3 Bucket:**
   - Go to [AWS S3 Console](https://console.aws.amazon.com/s3)
   - Click "Create bucket"
   - Bucket name: `media-management-[your-name]` (must be globally unique)
   - Region: `us-east-1` (or your preferred region)
   - Uncheck "Block all public access" (we need public read for CDN)
   - Create bucket

2. **Create IAM User:**
   - Go to [AWS IAM Console](https://console.aws.amazon.com/iam/)
   - Click "Users" → "Add users"
   - Username: `media-manager-app`
   - Click "Next"
   - Select "Attach policies directly"
   - Add policy: `AmazonS3FullAccess` (or create custom policy below)
   - Create user

3. **Generate Access Keys:**
   - Click on the user you just created
   - Go to "Security credentials" tab
   - Click "Create access key"
   - Choose "Application running outside AWS"
   - Copy the Access Key ID and Secret Access Key

4. **Update `.env`:**
   ```env
   AWS_ACCESS_KEY_ID="AKIA..."
   AWS_SECRET_ACCESS_KEY="wJal..."
   AWS_REGION="us-east-1"
   AWS_S3_BUCKET="media-management-yourname"
   ```

### Option B: Skip AWS for Now (Testing Only)

If you just want to test without AWS:

1. Comment out the upload-related code temporarily
2. Or use a mock S3 service like [LocalStack](https://localstack.cloud/)

**Note:** The upload functionality won't work without S3 configured.

---

## 🔧 Optional Configurations

### CDN (CloudFront) - Optional

Leave empty for now. After S3 is working, you can optionally set up CloudFront:

```env
CDN_URL=""  # Leave empty to use S3 URLs directly
```

When ready:
1. Create CloudFront distribution pointing to your S3 bucket
2. Update: `CDN_URL="https://d1234567.cloudfront.net"`

### Monitoring (Sentry) - Optional

```env
SENTRY_DSN=""  # Leave empty to disable error tracking
```

To enable:
1. Sign up at [sentry.io](https://sentry.io)
2. Create a project
3. Copy the DSN
4. Update: `SENTRY_DSN="https://...@sentry.io/..."`

### Logging - Optional

```env
LOG_LEVEL="info"  # Options: debug, info, warn, error
```

---

## 🚀 After Setup

Once you've updated `.env`, run:

```bash
# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed initial data (4 categories + admin user)
npm run db:seed

# Start development server
npm run dev
```

Visit: `http://localhost:3000`

---

## 🧪 Testing Your Setup

### Test 1: Database Connection

```bash
npm run db:studio
```

Should open Prisma Studio showing your database tables.

### Test 2: API Endpoints

```bash
# List categories (should return 4 seeded categories)
curl http://localhost:3000/api/categories
```

### Test 3: Upload (requires S3)

```bash
curl -X POST http://localhost:3000/api/upload \
  -F "file=@test-image.jpg" \
  -F 'metadata={"categoryId":"<category-id-from-db>","description":"Test upload from curl","tags":["test"]}'
```

---

## ⚙️ Custom S3 Policy (More Secure)

Instead of `AmazonS3FullAccess`, create a custom policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:PutObjectAcl"
      ],
      "Resource": "arn:aws:s3:::your-bucket-name/*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket"
      ],
      "Resource": "arn:aws:s3:::your-bucket-name"
    }
  ]
}
```

Replace `your-bucket-name` with your actual bucket name.

---

## 📋 Minimum Required to Start

**To run the app and see the UI:**
- ✅ `DATABASE_URL` only

**To test uploads:**
- ✅ `DATABASE_URL`
- ✅ `AWS_ACCESS_KEY_ID`
- ✅ `AWS_SECRET_ACCESS_KEY`
- ✅ `AWS_REGION`
- ✅ `AWS_S3_BUCKET`

Everything else is optional and can be added later!

---

## 🆘 Troubleshooting

### "Connection refused" when accessing database
- Check your `DATABASE_URL` is correct
- Verify Neon.tech database is active (not paused)
- Ensure `?sslmode=require` is at the end

### "Access Denied" on S3 upload
- Verify IAM user has S3 permissions
- Check access keys are correct
- Ensure bucket name matches
- Verify bucket allows public access

### "Bucket not found"
- Bucket names must be globally unique
- Check spelling matches exactly
- Verify region is correct

---

## 🔐 Security Notes

**Never commit `.env` to git!**
- `.env` is already in `.gitignore`
- Use `.env.example` for reference only
- Rotate keys if accidentally exposed

**Production:**
- Use environment variables in Vercel/hosting platform
- Never hardcode credentials
- Use separate AWS accounts/buckets for production

---

Ready to go? Update your `.env` and run `npm run db:migrate`! 🚀
