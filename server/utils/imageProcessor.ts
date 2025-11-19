import sharp from 'sharp'

export interface ProcessedImage {
  buffer: Buffer
  width: number
  height: number
  format: string
  size: number
}

/**
 * Resize image to target dimensions
 */
export async function resizeImage(
  buffer: Buffer,
  targetWidth: number,
  targetHeight: number,
  fit: 'cover' | 'contain' | 'fill' = 'cover'
): Promise<ProcessedImage> {
  const processed = await sharp(buffer)
    .resize(targetWidth, targetHeight, { fit })
    .withMetadata(false) // Strip EXIF data for privacy
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer({ resolveWithObject: true })

  return {
    buffer: processed.data,
    width: processed.info.width,
    height: processed.info.height,
    format: processed.info.format,
    size: processed.info.size
  }
}

/**
 * Extract image metadata
 */
export async function getImageMetadata(buffer: Buffer) {
  const metadata = await sharp(buffer).metadata()
  return {
    width: metadata.width || 0,
    height: metadata.height || 0,
    format: metadata.format || 'unknown',
    orientation: (metadata.width || 0) > (metadata.height || 0) ? 'landscape' : 'portrait',
    size: buffer.length
  }
}

/**
 * Process image for upload - creates 3 versions with EXIF rotation
 * Returns: original (rotated), standard (1920x1080), thumbnail (400x300)
 */
export async function processImageForUpload(originalBuffer: Buffer) {
  // Auto-rotate based on EXIF orientation FIRST
  const rotatedBuffer = await sharp(originalBuffer)
    .rotate() // Automatically rotates based on EXIF
    .toBuffer()

  // Get metadata AFTER rotation
  const metadata = await getImageMetadata(rotatedBuffer)

  // Generate standard size (1920x1080 - max, preserve aspect ratio)
  const standard = await resizeImage(rotatedBuffer, 1920, 1080, 'contain')

  // Generate thumbnail (400x300 - crop to fill)
  const thumbnail = await resizeImage(rotatedBuffer, 400, 300, 'cover')

  return {
    original: {
      buffer: rotatedBuffer,
      metadata
    },
    standard,
    thumbnail
  }
}
