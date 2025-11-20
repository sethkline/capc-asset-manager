<template>
  <div>
    <h2 class="text-3xl font-bold mb-6">Browse Media</h2>

    <!-- Filter Bar -->
    <Card class="mb-6">
      <template #content>
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-sm font-medium mb-2">Category</label>
            <Dropdown
              v-model="filters.categoryId"
              :options="categories"
              optionLabel="displayName"
              optionValue="id"
              placeholder="All categories"
              class="w-full"
              showClear
              @change="applyFilters"
            />
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">Start Date</label>
            <Calendar
              v-model="filters.startDate"
              dateFormat="yy-mm-dd"
              class="w-full"
              showIcon
              @date-select="applyFilters"
            />
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">End Date</label>
            <Calendar
              v-model="filters.endDate"
              dateFormat="yy-mm-dd"
              class="w-full"
              showIcon
              @date-select="applyFilters"
            />
          </div>

          <div>
            <label class="block text-sm font-medium mb-2">Search</label>
            <InputText
              v-model="filters.search"
              placeholder="Search descriptions..."
              class="w-full"
              @input="debounceSearch"
            />
          </div>
        </div>

        <div class="flex justify-end mt-4">
          <Button
            label="Clear Filters"
            icon="pi pi-times"
            text
            @click="clearFilters"
            :disabled="!hasActiveFilters"
          />
        </div>
      </template>
    </Card>

    <!-- Loading State -->
    <div v-if="loading" class="text-center py-12">
      <i class="pi pi-spin pi-spinner text-4xl text-gray-400 mb-4"></i>
      <p class="text-gray-500">Loading media...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="text-center py-12">
      <i class="pi pi-exclamation-circle text-6xl text-red-400 mb-4"></i>
      <p class="text-xl text-red-600 mb-2">Error loading media</p>
      <p class="text-gray-500">{{ error }}</p>
      <Button label="Retry" icon="pi pi-refresh" @click="loadMedia" class="mt-4" />
    </div>

    <!-- Empty State -->
    <div v-else-if="media.length === 0" class="text-center py-12">
      <i class="pi pi-images text-6xl text-gray-300 mb-4"></i>
      <p class="text-xl text-gray-500">No media found</p>
      <p class="text-sm text-gray-400 mt-2">
        {{ hasActiveFilters ? 'Try adjusting your filters' : 'Upload some media to get started' }}
      </p>
    </div>

    <!-- Gallery Grid -->
    <div v-else>
      <div class="mb-4 text-sm text-gray-600">
        Showing {{ media.length }} of {{ pagination.total }} items
      </div>

      <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
        <div
          v-for="item in media"
          :key="item.id"
          class="relative group cursor-pointer overflow-hidden rounded-lg bg-gray-100"
          @click="viewMedia(item)"
        >
          <img
            :src="item.urlThumbnail"
            :alt="item.description"
            class="w-full h-48 object-cover transition-transform group-hover:scale-110"
            loading="lazy"
          />
          <div class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all flex items-center justify-center">
            <i class="pi pi-eye text-white text-2xl opacity-0 group-hover:opacity-100 transition-opacity"></i>
          </div>
          <div class="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <p class="text-white text-xs truncate">{{ item.description }}</p>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <Paginator
        :rows="pagination.limit"
        :totalRecords="pagination.total"
        :first="(pagination.page - 1) * pagination.limit"
        @page="onPageChange"
        :rowsPerPageOptions="[12, 24, 48, 96]"
      />
    </div>

    <!-- Detail Modal -->
    <Dialog
      v-model:visible="showDetail"
      :modal="true"
      :style="{ width: '90vw', maxWidth: '800px' }"
      :dismissableMask="true"
    >
      <template #header>
        <span class="font-semibold">Media Details</span>
      </template>

      <div v-if="selectedMedia" class="space-y-4">
        <!-- Full Image -->
        <div class="relative bg-gray-100 rounded-lg overflow-hidden">
          <img
            :src="selectedMedia.urlStandard"
            :alt="selectedMedia.description"
            class="w-full rounded-lg"
            loading="lazy"
          />
        </div>

        <!-- Metadata Grid -->
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p class="font-semibold text-gray-600 mb-1">Category</p>
            <p class="text-gray-800">{{ selectedMedia.category.displayName }}</p>
          </div>
          <div>
            <p class="font-semibold text-gray-600 mb-1">Upload Date</p>
            <p class="text-gray-800">{{ formatDate(selectedMedia.uploadDate) }}</p>
          </div>
          <div>
            <p class="font-semibold text-gray-600 mb-1">Dimensions</p>
            <p class="text-gray-800">{{ selectedMedia.width }} × {{ selectedMedia.height }}</p>
          </div>
          <div>
            <p class="font-semibold text-gray-600 mb-1">File Size</p>
            <p class="text-gray-800">{{ formatFileSize(selectedMedia.fileSize) }}</p>
          </div>
          <div class="col-span-2">
            <p class="font-semibold text-gray-600 mb-1">Description</p>
            <p class="text-gray-800">{{ selectedMedia.description }}</p>
          </div>
          <div v-if="selectedMedia.tags && selectedMedia.tags.length > 0" class="col-span-2">
            <p class="font-semibold text-gray-600 mb-2">Tags</p>
            <div class="flex flex-wrap gap-2">
              <Chip
                v-for="mediaTag in selectedMedia.tags"
                :key="mediaTag.tag.id"
                :label="mediaTag.tag.name"
              />
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex gap-2 pt-4 border-t">
          <Button
            label="Download Original"
            icon="pi pi-download"
            outlined
            @click="downloadMedia"
          />
          <Button
            label="Delete"
            icon="pi pi-trash"
            severity="danger"
            outlined
            @click="confirmDelete"
            :loading="deleting"
          />
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
const categories = ref([])
const media = ref([])
const loading = ref(false)
const error = ref(null)
const showDetail = ref(false)
const selectedMedia = ref(null)
const deleting = ref(false)

const filters = ref({
  categoryId: null,
  startDate: null,
  endDate: null,
  search: ''
})

const pagination = ref({
  page: 1,
  limit: 24,
  total: 0,
  totalPages: 0
})

// Computed property to check if any filters are active
const hasActiveFilters = computed(() => {
  return !!(filters.value.categoryId ||
            filters.value.startDate ||
            filters.value.endDate ||
            filters.value.search)
})

// Load categories on mount
async function loadCategories() {
  try {
    categories.value = await $fetch('/api/categories')
  } catch (err) {
    console.error('Failed to load categories:', err)
  }
}

// Load media with current filters and pagination
async function loadMedia() {
  loading.value = true
  error.value = null

  try {
    const params: any = {
      page: pagination.value.page,
      limit: pagination.value.limit
    }

    if (filters.value.categoryId) {
      params.categoryId = filters.value.categoryId
    }
    if (filters.value.startDate) {
      params.startDate = filters.value.startDate.toISOString()
    }
    if (filters.value.endDate) {
      params.endDate = filters.value.endDate.toISOString()
    }
    if (filters.value.search) {
      params.search = filters.value.search
    }

    const response = await $fetch('/api/media', { params })
    media.value = response.media
    pagination.value = response.pagination
  } catch (err) {
    console.error('Failed to load media:', err)
    error.value = 'Failed to load media. Please try again.'
  } finally {
    loading.value = false
  }
}

// Debounced search
let searchTimeout: any
function debounceSearch() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    pagination.value.page = 1 // Reset to first page on new search
    loadMedia()
  }, 500)
}

// Apply filters
function applyFilters() {
  pagination.value.page = 1 // Reset to first page when filters change
  loadMedia()
}

// Clear all filters
function clearFilters() {
  filters.value = {
    categoryId: null,
    startDate: null,
    endDate: null,
    search: ''
  }
  pagination.value.page = 1
  loadMedia()
}

// Handle page change
function onPageChange(event: any) {
  pagination.value.page = event.page + 1
  pagination.value.limit = event.rows
  loadMedia()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// View media details
function viewMedia(item: any) {
  selectedMedia.value = item
  showDetail.value = true
}

// Download media
function downloadMedia() {
  if (selectedMedia.value) {
    window.open(selectedMedia.value.urlOriginal, '_blank')
  }
}

// Confirm and delete media
async function confirmDelete() {
  if (!selectedMedia.value) return

  if (!confirm(`Are you sure you want to delete this media?\n\n"${selectedMedia.value.description}"\n\nThis action cannot be undone.`)) {
    return
  }

  deleting.value = true
  try {
    await $fetch(`/api/media/${selectedMedia.value.id}`, {
      method: 'DELETE'
    })

    showDetail.value = false
    selectedMedia.value = null

    // Reload media list
    await loadMedia()

    // Show success message (you could use PrimeVue Toast here)
    alert('Media deleted successfully')
  } catch (err) {
    console.error('Failed to delete media:', err)
    alert('Failed to delete media. Please try again.')
  } finally {
    deleting.value = false
  }
}

// Utility functions
function formatDate(dateString: string) {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function formatFileSize(bytes: number) {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}

// Lifecycle hooks
onMounted(() => {
  loadCategories()
  loadMedia()
})

// Cleanup on unmount
onUnmounted(() => {
  clearTimeout(searchTimeout)
})
</script>

<style scoped>
/* Additional custom styles if needed */
</style>
