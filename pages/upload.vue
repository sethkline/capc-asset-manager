<template>
  <div>
    <h2 class="text-3xl font-bold mb-6">Upload Media</h2>

    <!-- File Upload Section -->
    <Card class="mb-6">
      <template #content>
        <FileUpload
          :multiple="true"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          :maxFileSize="10000000"
          :fileLimit="20"
          :customUpload="true"
          @select="onFileSelect"
          chooseLabel="Select Images"
          :showUploadButton="false"
          :showCancelButton="false"
        >
          <template #empty>
            <div class="text-center py-12">
              <i class="pi pi-cloud-upload text-6xl text-gray-300 mb-4"></i>
              <h3 class="text-xl font-semibold text-gray-700 mb-2">Drag and Drop Files Here</h3>
              <p class="text-gray-500 mb-2">or click to browse</p>
              <p class="text-sm text-gray-400">
                Supports: JPG, PNG, WEBP (Max 10MB per file)
              </p>
            </div>
          </template>
        </FileUpload>
      </template>
    </Card>

    <!-- Selected Files List -->
    <div v-if="selectedFiles.length > 0" class="space-y-4">
      <Card v-for="(fileData, index) in selectedFiles" :key="index" class="mb-4">
        <template #content>
          <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
            <!-- File Preview -->
            <div class="col-span-1">
              <img
                :src="fileData.preview"
                :alt="fileData.file.name"
                class="w-full h-32 object-cover rounded border border-gray-200"
              />
              <p class="text-xs text-gray-500 mt-2 truncate">{{ fileData.file.name }}</p>
              <p class="text-xs text-gray-400">
                {{ formatFileSize(fileData.file.size) }}
              </p>
            </div>

            <!-- Metadata Form -->
            <div class="col-span-3 space-y-4">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <!-- Category Dropdown -->
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-2">
                    Category <span class="text-red-500">*</span>
                  </label>
                  <Dropdown
                    v-model="fileData.metadata.categoryId"
                    :options="categories"
                    optionLabel="displayName"
                    optionValue="id"
                    placeholder="Select a category"
                    class="w-full"
                    :class="{ 'border-red-500': fileData.errors.categoryId }"
                    @change="validateFile(index)"
                  >
                    <template #value="slotProps">
                      <div v-if="slotProps.value" class="flex items-center gap-2">
                        <span>{{ getCategoryIcon(slotProps.value) }}</span>
                        <span>{{ getCategoryName(slotProps.value) }}</span>
                      </div>
                      <span v-else>{{ slotProps.placeholder }}</span>
                    </template>
                    <template #option="slotProps">
                      <div class="flex items-center gap-2">
                        <span>{{ slotProps.option.icon || '📁' }}</span>
                        <span>{{ slotProps.option.displayName }}</span>
                      </div>
                    </template>
                  </Dropdown>
                  <small v-if="fileData.errors.categoryId" class="text-red-500">
                    {{ fileData.errors.categoryId }}
                  </small>
                </div>

                <!-- Tags Input -->
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-2">
                    Tags (optional)
                  </label>
                  <Chips
                    v-model="fileData.metadata.tags"
                    placeholder="Add tags (press Enter)"
                    class="w-full"
                  />
                </div>
              </div>

              <!-- Description -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">
                  Description <span class="text-red-500">*</span>
                </label>
                <Textarea
                  v-model="fileData.metadata.description"
                  rows="3"
                  placeholder="Enter a description (minimum 10 characters)"
                  class="w-full"
                  :class="{ 'border-red-500': fileData.errors.description }"
                  @input="validateFile(index)"
                />
                <div class="flex justify-between items-center mt-1">
                  <small v-if="fileData.errors.description" class="text-red-500">
                    {{ fileData.errors.description }}
                  </small>
                  <small class="text-gray-400">
                    {{ fileData.metadata.description.length }} / 10 min
                  </small>
                </div>
              </div>

              <!-- Remove Button -->
              <div class="flex justify-end">
                <Button
                  label="Remove File"
                  icon="pi pi-times"
                  severity="danger"
                  text
                  @click="removeFile(index)"
                />
              </div>
            </div>
          </div>
        </template>
      </Card>

      <!-- Action Buttons -->
      <Card>
        <template #content>
          <div class="flex justify-between items-center">
            <div>
              <p class="text-gray-700 font-medium">
                {{ selectedFiles.length }} file{{ selectedFiles.length !== 1 ? 's' : '' }} ready
              </p>
              <p class="text-sm text-gray-500">
                {{ validFilesCount }} valid, {{ invalidFilesCount }} need attention
              </p>
            </div>
            <div class="flex gap-3">
              <Button
                label="Clear All"
                icon="pi pi-trash"
                severity="secondary"
                outlined
                @click="clearAll"
                :disabled="uploading"
              />
              <Button
                label="Upload All"
                icon="pi pi-upload"
                :loading="uploading"
                :disabled="!canUpload || uploading"
                @click="uploadAll"
              />
            </div>
          </div>

          <!-- Upload Progress -->
          <div v-if="uploading" class="mt-4">
            <div class="flex justify-between text-sm text-gray-600 mb-2">
              <span>Uploading files...</span>
              <span>{{ uploadProgress.completed }} / {{ uploadProgress.total }}</span>
            </div>
            <ProgressBar :value="uploadProgressPercentage" />
          </div>
        </template>
      </Card>
    </div>

    <!-- Empty State -->
    <Card v-else>
      <template #content>
        <div class="text-center py-12">
          <i class="pi pi-images text-6xl text-gray-300 mb-4"></i>
          <h3 class="text-xl font-semibold text-gray-700 mb-2">No Files Selected</h3>
          <p class="text-gray-500">
            Use the upload area above to select or drag files
          </p>
        </div>
      </template>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'primevue/usetoast'

interface Category {
  id: string
  name: string
  displayName: string
  icon: string | null
}

interface FileMetadata {
  categoryId: string
  description: string
  tags: string[]
}

interface FileData {
  file: File
  preview: string
  metadata: FileMetadata
  errors: {
    categoryId?: string
    description?: string
  }
  isValid: boolean
}

const toast = useToast()

// State
const categories = ref<Category[]>([])
const selectedFiles = ref<FileData[]>([])
const uploading = ref(false)
const uploadProgress = ref({
  completed: 0,
  total: 0
})
const loadingCategories = ref(true)

// Computed
const validFilesCount = computed(() => {
  return selectedFiles.value.filter(f => f.isValid).length
})

const invalidFilesCount = computed(() => {
  return selectedFiles.value.filter(f => !f.isValid).length
})

const canUpload = computed(() => {
  return selectedFiles.value.length > 0 && selectedFiles.value.every(f => f.isValid)
})

const uploadProgressPercentage = computed(() => {
  if (uploadProgress.value.total === 0) return 0
  return Math.round((uploadProgress.value.completed / uploadProgress.value.total) * 100)
})

// Load categories on mount
onMounted(async () => {
  try {
    categories.value = await $fetch('/api/categories')
  } catch (error) {
    console.error('Failed to load categories:', error)
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Failed to load categories',
      life: 3000
    })
  } finally {
    loadingCategories.value = false
  }
})

// File selection handler
const onFileSelect = (event: any) => {
  const files = event.files as File[]

  for (const file of files) {
    // Create preview URL
    const preview = URL.createObjectURL(file)

    // Add to selected files
    selectedFiles.value.push({
      file,
      preview,
      metadata: {
        categoryId: '',
        description: '',
        tags: []
      },
      errors: {},
      isValid: false
    })
  }

  // Clear the file input to allow re-selecting same files
  event.files = []
}

// Validate a single file
const validateFile = (index: number) => {
  const fileData = selectedFiles.value[index]
  const errors: any = {}

  // Validate category
  if (!fileData.metadata.categoryId) {
    errors.categoryId = 'Category is required'
  }

  // Validate description
  if (!fileData.metadata.description) {
    errors.description = 'Description is required'
  } else if (fileData.metadata.description.length < 10) {
    errors.description = 'Description must be at least 10 characters'
  }

  fileData.errors = errors
  fileData.isValid = Object.keys(errors).length === 0
}

// Remove a file
const removeFile = (index: number) => {
  const fileData = selectedFiles.value[index]

  // Revoke preview URL to free memory
  URL.revokeObjectURL(fileData.preview)

  // Remove from array
  selectedFiles.value.splice(index, 1)
}

// Clear all files
const clearAll = () => {
  // Revoke all preview URLs
  selectedFiles.value.forEach(fileData => {
    URL.revokeObjectURL(fileData.preview)
  })

  // Clear array
  selectedFiles.value = []

  // Reset upload progress
  uploadProgress.value = { completed: 0, total: 0 }
}

// Upload all files
const uploadAll = async () => {
  // Validate all files first
  selectedFiles.value.forEach((_, index) => validateFile(index))

  if (!canUpload.value) {
    toast.add({
      severity: 'warn',
      summary: 'Validation Error',
      detail: 'Please fix all errors before uploading',
      life: 3000
    })
    return
  }

  uploading.value = true
  uploadProgress.value = {
    completed: 0,
    total: selectedFiles.value.length
  }

  const results = {
    success: 0,
    failed: 0,
    errors: [] as string[]
  }

  // Upload files sequentially
  for (let i = 0; i < selectedFiles.value.length; i++) {
    const fileData = selectedFiles.value[i]

    try {
      // Create FormData
      const formData = new FormData()
      formData.append('file', fileData.file)
      formData.append('metadata', JSON.stringify({
        categoryId: fileData.metadata.categoryId,
        description: fileData.metadata.description,
        tags: fileData.metadata.tags
      }))

      // Upload to API
      await $fetch('/api/upload', {
        method: 'POST',
        body: formData
      })

      results.success++
      uploadProgress.value.completed++

    } catch (error: any) {
      console.error(`Failed to upload ${fileData.file.name}:`, error)
      results.failed++
      results.errors.push(`${fileData.file.name}: ${error.data?.message || 'Upload failed'}`)
      uploadProgress.value.completed++
    }
  }

  uploading.value = false

  // Show results
  if (results.success > 0) {
    toast.add({
      severity: 'success',
      summary: 'Upload Complete',
      detail: `${results.success} file${results.success !== 1 ? 's' : ''} uploaded successfully`,
      life: 5000
    })
  }

  if (results.failed > 0) {
    toast.add({
      severity: 'error',
      summary: 'Upload Errors',
      detail: `${results.failed} file${results.failed !== 1 ? 's' : ''} failed to upload`,
      life: 5000
    })

    // Log errors to console
    console.error('Upload errors:', results.errors)
  }

  // Clear successfully uploaded files
  if (results.success > 0 && results.failed === 0) {
    clearAll()
  } else if (results.success > 0) {
    // Remove only successful uploads (for now just clear all)
    clearAll()
  }
}

// Helper functions
const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

const getCategoryIcon = (categoryId: string): string => {
  const category = categories.value.find(c => c.id === categoryId)
  return category?.icon || '📁'
}

const getCategoryName = (categoryId: string): string => {
  const category = categories.value.find(c => c.id === categoryId)
  return category?.displayName || ''
}

// Cleanup on unmount
onBeforeUnmount(() => {
  selectedFiles.value.forEach(fileData => {
    URL.revokeObjectURL(fileData.preview)
  })
})
</script>
