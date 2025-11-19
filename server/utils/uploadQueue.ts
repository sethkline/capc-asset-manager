import PQueue from 'p-queue'

/**
 * Global image processing queue with concurrency limit
 * Prevents server overload during bulk uploads by processing max 3 images at once
 */
export const imageProcessingQueue = new PQueue({ concurrency: 3 })

/**
 * Get current queue statistics
 */
export function getQueueStats() {
  return {
    pending: imageProcessingQueue.pending,
    size: imageProcessingQueue.size,
    isPaused: imageProcessingQueue.isPaused
  }
}
