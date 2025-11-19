// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },

  modules: ['@primevue/nuxt-module'],

  primevue: {
    options: {
      ripple: true,
      theme: {
        preset: 'Aura'
      }
    }
  },

  css: [
    'primeicons/primeicons.css'
  ],

  runtimeConfig: {
    // Server-only (private)
    databaseUrl: process.env.DATABASE_URL,
    awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID,
    awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    awsRegion: process.env.AWS_REGION || 'us-east-1',
    awsS3Bucket: process.env.AWS_S3_BUCKET,
    maxFileSize: 10 * 1024 * 1024, // 10MB
    maxImageDimensions: 8000,

    // Public (exposed to client)
    public: {
      cdnUrl: process.env.CDN_URL || ''
    }
  }
})
