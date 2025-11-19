<template>
  <div>
    <h2 class="text-3xl font-bold mb-6">Dashboard</h2>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <Card>
        <template #title>
          <div class="flex items-center gap-3">
            <i class="pi pi-images text-blue-600 text-2xl"></i>
            <span>Total Media</span>
          </div>
        </template>
        <template #content>
          <p class="text-4xl font-bold text-gray-800">{{ stats.totalMedia }}</p>
          <p class="text-sm text-gray-500 mt-2">Files uploaded</p>
        </template>
      </Card>

      <Card>
        <template #title>
          <div class="flex items-center gap-3">
            <i class="pi pi-folder text-green-600 text-2xl"></i>
            <span>Categories</span>
          </div>
        </template>
        <template #content>
          <p class="text-4xl font-bold text-gray-800">{{ stats.totalCategories }}</p>
          <p class="text-sm text-gray-500 mt-2">Active categories</p>
        </template>
      </Card>

      <Card>
        <template #title>
          <div class="flex items-center gap-3">
            <i class="pi pi-tag text-purple-600 text-2xl"></i>
            <span>Tags</span>
          </div>
        </template>
        <template #content>
          <p class="text-4xl font-bold text-gray-800">{{ stats.totalTags }}</p>
          <p class="text-sm text-gray-500 mt-2">Unique tags</p>
        </template>
      </Card>
    </div>

    <Card>
      <template #title>Welcome to Media Management Server</template>
      <template #content>
        <div class="space-y-4">
          <p class="text-gray-700">
            Your media management system is ready to use. Get started by:
          </p>
          <ul class="list-disc list-inside space-y-2 text-gray-600">
            <li>Uploading media files through the <NuxtLink to="/upload" class="text-blue-600 hover:underline">Upload page</NuxtLink></li>
            <li>Browsing and managing your media in the <NuxtLink to="/media" class="text-blue-600 hover:underline">Media library</NuxtLink></li>
            <li>Organizing with <NuxtLink to="/categories" class="text-blue-600 hover:underline">Categories</NuxtLink></li>
          </ul>
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup lang="ts">
const stats = ref({
  totalMedia: 0,
  totalCategories: 0,
  totalTags: 0
})

onMounted(async () => {
  try {
    // Load categories to get count
    const categories = await $fetch('/api/categories')
    stats.value.totalCategories = categories.length

    // Load media to get count
    const mediaResponse = await $fetch('/api/media?limit=1')
    stats.value.totalMedia = mediaResponse.pagination.total
  } catch (error) {
    console.error('Failed to load stats:', error)
  }
})
</script>
