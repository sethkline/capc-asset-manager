<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Header -->
    <header class="bg-white shadow-sm border-b">
      <div class="px-8 py-4 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <i class="pi pi-images text-3xl text-blue-600"></i>
          <h1 class="text-2xl font-bold text-gray-800">Media Manager</h1>
        </div>
      </div>
    </header>

    <div class="flex">
      <!-- Sidebar -->
      <aside class="w-64 bg-white border-r min-h-screen sticky top-0">
        <nav class="p-4 space-y-2">
          <NuxtLink
            v-for="item in menuItems"
            :key="item.path"
            :to="item.path"
            class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-100 transition-colors text-gray-700"
            active-class="bg-blue-50 text-blue-600 font-semibold"
          >
            <i :class="item.icon" class="text-lg"></i>
            <span>{{ item.label }}</span>
          </NuxtLink>
        </nav>
      </aside>

      <!-- Main Content -->
      <main class="flex-1 p-8">
        <slot />
      </main>
    </div>

    <!-- Global Toast -->
    <Toast />
  </div>
</template>

<script setup lang="ts">
const menuItems = [
  { path: '/', label: 'Dashboard', icon: 'pi pi-home' },
  { path: '/upload', label: 'Upload Media', icon: 'pi pi-upload' },
  { path: '/media', label: 'Browse Media', icon: 'pi pi-images' },
  { path: '/categories', label: 'Categories', icon: 'pi pi-folder' }
]
</script>

<style scoped>
/* Add Tailwind-style utilities if needed */
</style>
