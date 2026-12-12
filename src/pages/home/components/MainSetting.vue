<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { onBeforeRouteUpdate, useRouter } from 'vue-router'
import { useMessage } from 'naive-ui'
import { syncChangeNotice } from '../drive-messages'
import SettingSelection from './SettingSelection.vue'
import AiConnections from './AiConnections.vue'
import ConfirmationDialog from './ConfirmationDialog.vue'
import BackupSettings from './BackupSettings.vue'
import SettingsActions from './SettingsActions.vue'
import SettingsContextAction from './SettingsContextAction.vue'
import { providerOptions } from '@/domain/search-launcher'
import { appearanceChoices, iconChoices, normalizeSettings, themeChoices } from '@/domain/settings'
import type { Settings } from '@/types'
import { useSettingStore } from '@/stores/setting'
import { useSiteStore } from '@/stores/site'

const settingStore = useSettingStore()
const siteStore = useSiteStore()
const router = useRouter()
const message = useMessage()
const restoring = ref(false)
const confirmingRestore = ref(false)
let active = true
onBeforeUnmount(() => {
  active = false
})
const pending = shallowRef<Partial<Settings>[]>([])
const preferences = computed(() => Object.assign({}, settingStore.settings, ...pending.value) as Settings)
let lastSave = Promise.resolve()

function save(changes: Partial<Settings>) {
  pending.value = [...pending.value, changes]
  lastSave = lastSave.then(async () => {
    try {
      await siteStore.savePreferences(changes)
    }
    catch {
      message.error('Your browser could not save these preferences.')
    }
    finally {
      pending.value = pending.value.slice(1)
    }
  })
}

onBeforeRouteUpdate(() => lastSave)

async function restoreDefaults() {
  if (restoring.value)
    return
  restoring.value = true
  try {
    await lastSave
    await siteStore.restoreSavedState(undefined, normalizeSettings())
    if (active) {
      message.success('Defaults restored.')
      await router.push('/')
    }
  }
  catch {
    if (active)
      message.error('This browser could not restore the defaults.')
  }
  finally {
    restoring.value = false
  }
}
</script>

<template>
  <section class="preferences" aria-label="Preferences" :aria-busy="restoring" :inert="restoring">
    <div class="preference-groups">
      <section aria-labelledby="appearance-heading">
        <h2 id="appearance-heading">
          Theme & appearance
        </h2>
        <SettingSelection :model-value="preferences.theme" title="Theme palette" :options="themeChoices" @update:model-value="save({ theme: $event })" />
        <SettingSelection :model-value="preferences.siteStyle" title="Appearance" :options="appearanceChoices" @update:model-value="save({ siteStyle: $event })" />
      </section>

      <section aria-labelledby="links-heading">
        <h2 id="links-heading">
          Bookmarks & links
        </h2>
        <SettingSelection :model-value="preferences.defaultProvider" title="Default AI or search engine" :options="providerOptions" @update:model-value="save({ defaultProvider: $event })" />
        <SettingSelection :model-value="preferences.iconStyle" title="Link icons" :options="iconChoices" @update:model-value="save({ iconStyle: $event })" />
      </section>
      <BackupSettings class="preference-tools" />
      <section class="preference-tools" aria-labelledby="ai-settings-heading">
        <h2 id="ai-settings-heading">
          AI assistant
        </h2>
        <AiConnections />
      </section>
    </div>
    <SettingsActions>
      <SettingsContextAction @click="confirmingRestore = true">
        <template #icon>
          <span i-carbon:undo />
        </template>
        Restore defaults
      </SettingsContextAction>
    </SettingsActions>
  </section>

  <ConfirmationDialog
    :show="confirmingRestore"
    title="Restore defaults"
    confirm-label="Restore"
    :busy="restoring"
    @cancel="confirmingRestore = false"
    @confirm="restoreDefaults"
  >
    <p>This replaces your bookmarks and preferences on this device with the defaults.</p>
    <p v-if="settingStore.driveUsed">
      {{ syncChangeNotice }}
    </p>
  </ConfirmationDialog>
</template>

<style scoped>
.preferences {
  --preference-row-height: 52px;
  --preference-columns: minmax(0, 1fr) max(13.5rem, 48%);
  width: min(100%, 1050px);
  margin: 0 auto;
  padding-block: 12px 28px;
  color: var(--text-c);
  font-size: 14px;
  line-height: 1.45;
}
.preference-groups {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 36px clamp(32px, 6vw, 88px);
}
.preference-groups > section { min-width: 0; container-type: inline-size; }
.preferences :deep(h2) {
  margin: 0 0 10px;
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -.02em;
}
@media (max-width: 720px) {
  .preference-groups { grid-template-columns: minmax(0, 1fr); gap: 22px; }
  .preference-groups > section + section {
    padding-top: 20px;
    border-top: 1px solid color-mix(in srgb, currentColor 14%, transparent);
  }
}
</style>

<style>
@media (pointer: coarse) and (forced-colors: none) {
  .preference-groups .app-select select {
    border-block: 4px solid transparent;
    border-radius: .375rem / calc(.375rem + 4px);
    background-clip: padding-box;
  }
}
</style>
