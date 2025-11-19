import { getQueueStats } from '~/server/utils/uploadQueue'

export default defineEventHandler(async (event) => {
  return getQueueStats()
})
