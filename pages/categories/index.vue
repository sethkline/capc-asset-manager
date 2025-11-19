<template>
  <div>
    <h2 class="text-3xl font-bold mb-6">Categories</h2>

    <Card class="mb-6">
      <template #content>
        <div class="flex justify-between items-center">
          <p class="text-gray-700">Manage your media categories</p>
          <Button label="Create Category" icon="pi pi-plus" disabled />
        </div>
      </template>
    </Card>

    <Card v-if="loading">
      <template #content>
        <div class="text-center py-8">
          <i class="pi pi-spin pi-spinner text-4xl text-gray-400"></i>
        </div>
      </template>
    </Card>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <Card v-for="category in categories" :key="category.id">
        <template #title>
          <div class="flex items-center gap-3">
            <span class="text-2xl">{{ category.icon || '📁' }}</span>
            <span>{{ category.displayName }}</span>
          </div>
        </template>
        <template #content>
          <p class="text-gray-600 text-sm mb-4">{{ category.description }}</p>
          <p class="text-gray-500 text-sm">
            <i class="pi pi-images mr-2"></i>
            {{ category._count?.media || 0 }} media files
          </p>
        </template>
      </Card>
    </div>

    <Card v-if="!loading && categories.length === 0">
      <template #content>
        <div class="text-center py-12">
          <i class="pi pi-folder text-6xl text-gray-300 mb-4"></i>
          <h3 class="text-xl font-semibold text-gray-700 mb-2">No Categories Yet</h3>
          <p class="text-gray-500">
            Categories will be created when you seed the database.
          </p>
          <p class="text-sm text-gray-400 mt-4">
            Run: npm run db:seed
          </p>
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup lang="ts">
const categories = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    categories.value = await $fetch('/api/categories')
  } catch (error) {
    console.error('Failed to load categories:', error)
  } finally {
    loading.value = false
  }
})
</script>
