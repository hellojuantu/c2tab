<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { syncChangeNotice } from '../drive-messages'
import DriveSyncSettings from './DriveSyncSettings.vue'
import ConfirmationDialog from './ConfirmationDialog.vue'
import PreferenceActionRow from './PreferenceActionRow.vue'
import { readBackup } from '@/domain/backup'
import type { Backup } from '@/domain/backup'
import { useSettingStore } from '@/stores/setting'
import { useSiteStore } from '@/stores/site'

const settingStore = useSettingStore()
const siteStore = useSiteStore()
const importButton = ref<HTMLButtonElement>()
const fileInput = ref<HTMLInputElement | null>(null)
const status = ref('')
const pendingBackup = shallowRef<Backup | null>(null)
const busy = ref(false)
const bookmarkCount = computed(() => pendingBackup.value?.data?.reduce((count, category) =>
  count + category.groupList.reduce((total, group) => total + group.siteList.length, 0), 0))

async function restore() {
  const backup = pendingBackup.value
  if (!backup || busy.value)
    return
  busy.value = true
  try {
    await siteStore.restoreSavedState(backup.data ?? undefined, backup.settings)
    status.value = 'Backup restored.'
  }
  catch {
    status.value = 'Your browser could not save the restored bookmarks and preferences.'
  }
  finally {
    busy.value = false
    pendingBackup.value = null
  }
}

async function exportFile() {
  let json: string
  try {
    json = await siteStore.exportSavedBackup()
  }
  catch {
    status.value = 'Your saved bookmarks and preferences could not be read.'
    return
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.download = `C2Tab_${new Date().toISOString().slice(0, 10)}.json`
  link.href = url
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function importFile() {
  const file = fileInput.value?.files?.[0]
  if (!file || !fileInput.value || busy.value || pendingBackup.value)
    return
  fileInput.value.value = ''
  status.value = ''
  busy.value = true
  try {
    pendingBackup.value = readBackup(await file.text())
  }
  catch {
    status.value = 'Choose a valid C2Tab JSON backup.'
  }
  finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="backup" aria-label="Sync and backups">
    <h2>Sync and backups</h2>
    <DriveSyncSettings />
    <PreferenceActionRow label="Local backup file">
      <button type="button" @click="exportFile">
        Export JSON
      </button>
      <button ref="importButton" type="button" :disabled="busy" @click="fileInput?.click()">
        Import JSON
      </button>
      <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="importFile">
    </PreferenceActionRow>
    <p v-if="status" class="status" role="status">
      {{ status }}
    </p>
    <ConfirmationDialog
      :show="pendingBackup !== null"
      title="Restore backup?"
      confirm-label="Restore"
      :busy="busy"
      :return-focus-to="importButton"
      @cancel="pendingBackup = null"
      @confirm="restore"
    >
      <p v-if="bookmarkCount === undefined">
        This backup uses the default bookmarks. Restoring it replaces your current bookmarks with the defaults and applies the saved preferences.
      </p>
      <p v-else>
        {{ `This replaces the bookmarks on this device with the ones in the backup (${bookmarkCount} total) and restores the saved preferences.` }}
      </p>
      <p v-if="settingStore.driveUsed">
        {{ syncChangeNotice }}
      </p>
    </ConfirmationDialog>
  </section>
</template>

<style scoped>
.backup { color: var(--text-c); min-width: 0; }
.status { margin: 12px 0; color: var(--text-c-1); font-size: 14px; line-height: 1.5; }
</style>
