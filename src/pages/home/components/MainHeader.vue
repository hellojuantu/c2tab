<script setup lang="ts">
import { computed, ref } from 'vue'
import { NPopover, NTooltip } from 'naive-ui'
import { RouterLink } from 'vue-router'
import { driveProblems, lastCloudUpdateLabel } from '../drive-messages'
import { useDriveBackupStore } from '@/stores/drive-backup'
import { useSettingStore } from '@/stores/setting'
import { driveConfigured } from '@/utils/google-drive'

const settingStore = useSettingStore()
const drive = useDriveBackupStore()
const showDetails = ref(false)
const showTooltip = ref(false)
const statusButton = ref<HTMLButtonElement>()
const status = computed(() => {
  switch (drive.phase) {
    case 'connected': return 'Synced'
    case 'connecting': return 'Checking sync'
    case 'saving': return 'Syncing'
    case 'retry': return 'Sync failed'
    case 'paused':
    case 'reconnect': return 'Sync paused'
    default: return settingStore.driveUsed ? 'Sync paused' : ''
  }
})
const cloudLabel = computed(() => status.value || 'Connect Google Drive')
const problemText = computed(() => drive.problem ? driveProblems[drive.problem] : undefined)
const hoverStatus = computed(() => problemText.value ? `${cloudLabel.value} · ${problemText.value}` : cloudLabel.value)

function showPointerTooltip(event: PointerEvent) {
  if (event.pointerType === 'mouse' || event.pointerType === 'pen')
    showTooltip.value = true
}

function showFocusTooltip(event: FocusEvent) {
  if (event.currentTarget instanceof HTMLElement && event.currentTarget.matches(':focus-visible'))
    showTooltip.value = true
}

function handleCloudClick() {
  showTooltip.value = false
  if (!status.value)
    return drive.connect('interactive', { fromHome: true })
}

function closeDetails() {
  showDetails.value = false
  statusButton.value?.focus()
  showTooltip.value = false
}
function reconnect() {
  closeDetails()
  return drive.connect('interactive', { fromHome: true })
}
const syncAction = computed(() => {
  if (drive.phase === 'connected')
    return { label: 'Pause syncing', run: drive.pause }
  if (drive.phase === 'retry')
    return { label: 'Retry', run: reconnect }
  if (drive.phase === 'paused' || drive.phase === 'reconnect' || (drive.phase === 'disconnected' && settingStore.driveUsed))
    return { label: 'Resume syncing', run: reconnect }
  return undefined
})
</script>

<template>
  <header class="page-header">
    <RouterLink class="brand-link" to="/" aria-label="C2Tab">
      <img src="/svg/logo.svg" width="32" height="22" alt="">
    </RouterLink>
    <NTooltip
      v-if="!settingStore.isSetting && (driveConfigured || status)" :show="showTooltip && (!showDetails || !syncAction)" trigger="manual"
      placement="bottom-end" arrow-point-to-center style="max-width: min(18rem, calc(100vw - 24px));"
    >
      <template #trigger>
        <NPopover v-model:show="showDetails" :to="false" :disabled="!syncAction" trigger="click" placement="bottom-end" arrow-point-to-center>
          <template #trigger>
            <button
              ref="statusButton" type="button" class="backup-status" :aria-label="cloudLabel" :aria-description="problemText"
              :aria-expanded="syncAction ? showDetails : undefined" @click="handleCloudClick" @keydown.esc="closeDetails"
              @pointerenter="showPointerTooltip" @pointerleave="showTooltip = false" @focus="showFocusTooltip" @blur="showTooltip = false"
            >
              <span v-if="!status" i-carbon:cloud aria-hidden="true" />
              <svg v-else-if="drive.phase === 'connected'" class="drive-status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M6.5 19a5 5 0 0 1-.6-10 7 7 0 0 1 13.4 1.7A4.2 4.2 0 0 1 18 19Z" />
                <path d="m9 12.5 2.1 2.1 4.2-4.2" />
              </svg>
              <svg v-else-if="drive.phase === 'connecting' || drive.phase === 'saving'" class="drive-status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M6.5 19a5 5 0 0 1-.6-10 7 7 0 0 1 13.4 1.7A4.2 4.2 0 0 1 18 19Z" />
                <circle v-if="drive.phase === 'connecting'" class="drive-spinner" cx="12" cy="13" r="2.75" pathLength="100" stroke-dasharray="72 28" />
                <path v-else class="drive-upload-arrow" d="M12 16v-5m-2.5 2.5L12 11l2.5 2.5" />
              </svg>
              <span v-else i-carbon:cloud-offline class="drive-offline-icon" aria-hidden="true" />
            </button>
          </template>
          <div class="backup-detail" role="group" aria-label="Google Drive" @keydown.esc="closeDetails">
            <strong>Google Drive</strong>
            <div v-if="drive.lastSaved" class="backup-updated">
              <span>{{ lastCloudUpdateLabel }}</span>
              <time :datetime="drive.lastSaved.toISOString()">
                {{ drive.lastSaved.toLocaleString('en', { dateStyle: 'short', timeStyle: 'short' }) }}
              </time>
            </div>
            <span v-else-if="drive.phase === 'connected'">Up to date</span>
            <button v-if="syncAction" type="button" @click="syncAction.run()">
              {{ syncAction.label }}
            </button>
          </div>
        </NPopover>
      </template>
      <span role="tooltip">{{ hoverStatus }}</span>
    </NTooltip>
    <RouterLink
      class="settings-link"
      :to="settingStore.isSetting ? '/' : '/setting'"
      :aria-label="settingStore.isSetting ? 'Back to home' : 'Settings'"
    >
      <span v-if="settingStore.isSetting" i-carbon:home aria-hidden="true" />
      <span v-else i-carbon:settings-adjust aria-hidden="true" />
    </RouterLink>
  </header>
</template>

<style scoped>
.backup-status {
  display: inline-flex;
  align-items: center;
  min-height: 38px;
  min-width: 38px;
  justify-content: center;
  margin-inline-end: 12px;
  padding: 0 4px;
  border: 0;
  color: var(--text-c-1);
  background: transparent;
  cursor: pointer;
}
.backup-status span { font-size: 17px; }
.drive-status-icon { width: 22px; height: 22px; }
.backup-status .drive-offline-icon { font-size: 19px; }
.backup-status:hover { color: var(--text-c); }
.backup-status:focus-visible { border-radius: 9px; background: var(--site-hover-c); }
@media (prefers-reduced-motion: no-preference) {
  .drive-spinner { transform-box: fill-box; transform-origin: center; animation: drive-spin .9s linear infinite; }
  .drive-upload-arrow { animation: drive-upload 1.1s ease-in-out infinite; }
}
@keyframes drive-spin {
  to { transform: rotate(1turn); }
}
@keyframes drive-upload {
  50% { transform: translateY(-1.5px); }
}
@media (pointer: coarse) {
  .backup-status { min-width: 44px; min-height: 44px; }
}
.backup-detail { display: grid; gap: 4px; max-width: calc(100vw - 3rem); }
.backup-updated { display: flex; align-items: baseline; gap: .4em; white-space: nowrap; }
.backup-detail > button {
  justify-self: start;
  padding: 4px 0;
  color: inherit;
  background: transparent;
  font: inherit;
  text-align: start;
  text-decoration: underline;
  text-underline-offset: .2em;
  cursor: pointer;
}
.settings-link {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 9px;
}

.settings-link {
  border: 1px solid color-mix(in srgb, var(--text-c) 14%, transparent);
  color: var(--text-c);
  font-size: 18px;
}

.brand-link:hover,
.brand-link:focus-visible,
.settings-link:hover,
.settings-link:focus-visible {
  background: var(--site-hover-c);
}
</style>
