import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import crypto from 'crypto'

const config = useRuntimeConfig()

export const s3Client = new S3Client({
  region: config.awsRegion,
  credentials: {
    accessKeyId: config.awsAccessKeyId,
    secretAccessKey: config.awsSecretAccessKey
  }
})

/**
 * Generate a unique filename using timestamp + UUID + content hash
 * This prevents collisions even with identical filenames uploaded simultaneously
 */
export function generateUniqueFilename(originalFilename: string, buffer: Buffer): string {
  const ext = originalFilename.split('.').pop()?.toLowerCase() || 'jpg'

  // SHA-256 hash of file content for deduplication
  const hash = crypto.createHash('sha256').update(buffer).digest('hex').substring(0, 16)

  // UUID for uniqueness
  const uuid = crypto.randomUUID().split('-')[0] // First 8 chars

  // Timestamp for sorting
  const timestamp = Date.now()

  return `${timestamp}_${uuid}_${hash}.${ext}`
}

/**
 * Generate S3 key with organized structure:
 * {category}/{year}/{size}/{filename}
 */
export function generateS3Key(
  category: string,
  filename: string,
  size: 'original' | 'standard' | 'thumbnail'
): string {
  const year = new Date().getFullYear()
  return `${category}/${year}/${size}/${filename}`
}

/**
 * Upload file to S3 and return CDN URL
 */
export async function uploadToS3(
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: config.awsS3Bucket,
    Key: key,
    Body: buffer,
    ContentType: contentType,
    ACL: 'public-read'
  })

  await s3Client.send(command)

  // Return CDN URL if configured, otherwise S3 URL
  const cdnUrl = config.public.cdnUrl
  if (cdnUrl) {
    return `${cdnUrl}/${key}`
  }
  return `https://${config.awsS3Bucket}.s3.${config.awsRegion}.amazonaws.com/${key}`
}

/**
 * Delete file from S3
 */
export async function deleteFromS3(key: string): Promise<void> {
  const command = new DeleteObjectCommand({
    Bucket: config.awsS3Bucket,
    Key: key
  })

  await s3Client.send(command)
}
