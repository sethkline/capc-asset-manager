<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup>
// Global app setup
useHead({
  title: 'Media Management Server',
  meta: [
    { name: 'description', content: 'Production-ready media upload and management system' }
  ]
})
</script>
