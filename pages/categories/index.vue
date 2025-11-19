<template>
  <div>
    <h2 class="text-3xl font-bold mb-6">Categories</h2>

    <Card class="mb-6">
      <template #content>
        <div class="flex justify-between items-center">
          <p class="text-gray-700">Manage your media categories</p>
          <Button label="Create Category" icon="pi pi-plus" @click="openCreateDialog" />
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
          <p class="text-gray-600 text-sm mb-4">{{ category.description || 'No description' }}</p>
          <div class="flex items-center justify-between">
            <p class="text-gray-500 text-sm">
              <i class="pi pi-images mr-2"></i>
              {{ category._count?.media || 0 }} media files
            </p>
            <div class="flex gap-2">
              <Button
                icon="pi pi-pencil"
                size="small"
                outlined
                @click="openEditDialog(category)"
                title="Edit"
              />
              <Button
                icon="pi pi-trash"
                size="small"
                severity="danger"
                outlined
                @click="confirmDelete(category)"
                title="Delete"
              />
            </div>
          </div>
        </template>
      </Card>
    </div>

    <Card v-if="!loading && categories.length === 0">
      <template #content>
        <div class="text-center py-12">
          <i class="pi pi-folder text-6xl text-gray-300 mb-4"></i>
          <h3 class="text-xl font-semibold text-gray-700 mb-2">No Categories Yet</h3>
          <p class="text-gray-500">
            Create your first category to get started.
          </p>
        </div>
      </template>
    </Card>

    <!-- Create/Edit Dialog -->
    <Dialog
      v-model:visible="showDialog"
      :header="isEditMode ? 'Edit Category' : 'Create Category'"
      :modal="true"
      :style="{ width: '500px' }"
    >
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-2">
            Name <span class="text-red-500">*</span>
          </label>
          <InputText
            v-model="formData.name"
            placeholder="e.g., photos, videos"
            class="w-full"
            :class="{ 'p-invalid': errors.name }"
            :disabled="isEditMode"
          />
          <small class="text-gray-500">Lowercase letters, numbers, and dashes only</small>
          <small v-if="errors.name" class="block text-red-500 mt-1">{{ errors.name }}</small>
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">
            Display Name <span class="text-red-500">*</span>
          </label>
          <InputText
            v-model="formData.displayName"
            placeholder="e.g., Photos, Videos"
            class="w-full"
            :class="{ 'p-invalid': errors.displayName }"
          />
          <small v-if="errors.displayName" class="block text-red-500 mt-1">{{ errors.displayName }}</small>
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">Description</label>
          <Textarea
            v-model="formData.description"
            placeholder="Optional description"
            rows="3"
            class="w-full"
          />
        </div>

        <div>
          <label class="block text-sm font-medium mb-2">Icon (Emoji)</label>
          <InputText
            v-model="formData.icon"
            placeholder="e.g., 📷 🎥 📄"
            class="w-full"
            maxlength="2"
          />
          <small class="text-gray-500">Optional emoji icon</small>
        </div>
      </div>

      <template #footer>
        <Button label="Cancel" text @click="closeDialog" />
        <Button
          :label="isEditMode ? 'Update' : 'Create'"
          :loading="submitting"
          @click="submitForm"
        />
      </template>
    </Dialog>

    <!-- Delete Confirmation Dialog -->
    <ConfirmDialog />
    <Toast />
  </div>
</template>

<script setup lang="ts">
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'

const categories = ref([])
const loading = ref(true)
const showDialog = ref(false)
const isEditMode = ref(false)
const submitting = ref(false)
const currentCategory = ref(null)

const formData = ref({
  name: '',
  displayName: '',
  description: '',
  icon: ''
})

const errors = ref({
  name: '',
  displayName: ''
})

const confirm = useConfirm()
const toast = useToast()

// Validation
function validateName(name: string): boolean {
  if (!name || name.length === 0) {
    errors.value.name = 'Name is required'
    return false
  }
  if (name.length > 50) {
    errors.value.name = 'Name must be 50 characters or less'
    return false
  }
  if (!/^[a-z0-9-]+$/.test(name)) {
    errors.value.name = 'Name must contain only lowercase letters, numbers, and dashes'
    return false
  }
  errors.value.name = ''
  return true
}

function validateDisplayName(displayName: string): boolean {
  if (!displayName || displayName.length === 0) {
    errors.value.displayName = 'Display name is required'
    return false
  }
  if (displayName.length > 100) {
    errors.value.displayName = 'Display name must be 100 characters or less'
    return false
  }
  errors.value.displayName = ''
  return true
}

function validateForm(): boolean {
  const nameValid = validateName(formData.value.name)
  const displayNameValid = validateDisplayName(formData.value.displayName)
  return nameValid && displayNameValid
}

// Load categories
async function loadCategories() {
  loading.value = true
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
    loading.value = false
  }
}

// Dialog management
function openCreateDialog() {
  isEditMode.value = false
  currentCategory.value = null
  formData.value = {
    name: '',
    displayName: '',
    description: '',
    icon: ''
  }
  errors.value = {
    name: '',
    displayName: ''
  }
  showDialog.value = true
}

function openEditDialog(category: any) {
  isEditMode.value = true
  currentCategory.value = category
  formData.value = {
    name: category.name,
    displayName: category.displayName,
    description: category.description || '',
    icon: category.icon || ''
  }
  errors.value = {
    name: '',
    displayName: ''
  }
  showDialog.value = true
}

function closeDialog() {
  showDialog.value = false
  formData.value = {
    name: '',
    displayName: '',
    description: '',
    icon: ''
  }
  errors.value = {
    name: '',
    displayName: ''
  }
}

// Submit form
async function submitForm() {
  if (!validateForm()) {
    return
  }

  submitting.value = true

  try {
    if (isEditMode.value) {
      // Update category
      await $fetch(`/api/categories/${currentCategory.value.id}`, {
        method: 'PATCH',
        body: {
          displayName: formData.value.displayName,
          description: formData.value.description || undefined,
          icon: formData.value.icon || undefined
        }
      })

      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Category updated successfully',
        life: 3000
      })
    } else {
      // Create category
      await $fetch('/api/categories', {
        method: 'POST',
        body: {
          name: formData.value.name,
          displayName: formData.value.displayName,
          description: formData.value.description || undefined,
          icon: formData.value.icon || undefined
        }
      })

      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Category created successfully',
        life: 3000
      })
    }

    closeDialog()
    await loadCategories()
  } catch (error: any) {
    console.error('Failed to save category:', error)
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: error.data?.message || 'Failed to save category',
      life: 3000
    })
  } finally {
    submitting.value = false
  }
}

// Delete category
function confirmDelete(category: any) {
  confirm.require({
    message: `Are you sure you want to delete "${category.displayName}"?${
      category._count?.media > 0
        ? ' This category has media files and will be archived instead of deleted.'
        : ''
    }`,
    header: 'Confirm Delete',
    icon: 'pi pi-exclamation-triangle',
    acceptClass: 'p-button-danger',
    accept: async () => {
      await deleteCategory(category)
    }
  })
}

async function deleteCategory(category: any) {
  try {
    const result = await $fetch(`/api/categories/${category.id}`, {
      method: 'DELETE'
    })

    if (result.archived) {
      toast.add({
        severity: 'info',
        summary: 'Archived',
        detail: 'Category has media files and was archived instead of deleted',
        life: 4000
      })
    } else {
      toast.add({
        severity: 'success',
        summary: 'Deleted',
        detail: 'Category deleted successfully',
        life: 3000
      })
    }

    await loadCategories()
  } catch (error) {
    console.error('Failed to delete category:', error)
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Failed to delete category',
      life: 3000
    })
  }
}

onMounted(async () => {
  await loadCategories()
})
</script>
