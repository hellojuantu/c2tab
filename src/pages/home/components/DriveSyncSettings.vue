<script setup lang="ts">
import { computed, ref } from 'vue'
import { driveProblems, lastCloudUpdateLabel } from '../drive-messages'
import ConfirmationDialog from './ConfirmationDialog.vue'
import PreferenceActionRow from './PreferenceActionRow.vue'
import { useSettingStore } from '@/stores/setting'
import { useDriveBackupStore } from '@/stores/drive-backup'
import { driveConfigured } from '@/utils/google-drive'

const settings = useSettingStore()
const drive = useDriveBackupStore()

const confirmingDisconnect = ref(false)
const disconnecting = ref(false)
const busyLabel = computed(() => {
  if (disconnecting.value)
    return 'Disconnecting…'
  if (drive.phase === 'connecting')
    return settings.driveUsed ? 'Checking…' : 'Connecting…'
  if (drive.phase === 'saving')
    return 'Syncing…'
  return undefined
})

function confirmDisconnect(event: MouseEvent) {
  if (event.currentTarget instanceof HTMLButtonElement)
    event.currentTarget.focus()
  confirmingDisconnect.value = true
}

async function disconnect() {
  if (disconnecting.value)
    return
  disconnecting.value = true
  try {
    await drive.disconnect()
  }
  finally {
    disconnecting.value = false
    confirmingDisconnect.value = false
  }
}

const syncStatus = computed(() => {
  if (drive.problem)
    return driveProblems[drive.problem]
  if (drive.phase !== 'connected')
    return undefined
  if (drive.lastSaved)
    return `${lastCloudUpdateLabel} · ${drive.lastSaved.toLocaleString('en', { dateStyle: 'short', timeStyle: 'short' })}`
  return 'Up to date'
})
</script>

<template>
  <PreferenceActionRow label="Google Drive sync" aria-live="polite">
    <button v-if="settings.driveUsed" type="button" :disabled="!!busyLabel" :title="syncStatus" @click="confirmDisconnect">
      {{ busyLabel ?? 'Disconnect' }}
    </button>
    <button v-else-if="!driveConfigured" type="button" disabled :title="driveProblems.config">
      Unavailable
    </button>
    <button v-else type="button" :disabled="!!busyLabel" :title="syncStatus" @click="drive.connect()">
      {{ busyLabel ?? 'Connect' }}
    </button>
  </PreferenceActionRow>
  <ConfirmationDialog
    :show="confirmingDisconnect"
    title="Disconnect Google Drive sync?"
    confirm-label="Disconnect"
    :busy="disconnecting"
    @cancel="confirmingDisconnect = false"
    @confirm="disconnect"
  >
    <p>This browser will stop syncing. Your local bookmarks and the file in Drive will be kept.</p>
  </ConfirmationDialog>
</template>
