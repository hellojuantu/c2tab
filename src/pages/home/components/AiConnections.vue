<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import PreferenceActionRow from './PreferenceActionRow.vue'

const organizeLabel = 'Organize bookmarks'
const setupUrl = new URL('/agent-integrations/setup.md', location.origin).href
const prompt = `Follow the guide to organize bookmarks in the C2Tab tab I share.\nSetup: ${setupUrl}`
const copyState = ref<'idle' | 'copied' | 'failed'>('idle')

let resetFeedback: ReturnType<typeof setTimeout>
onBeforeUnmount(() => clearTimeout(resetFeedback))

async function copyPrompt() {
  clearTimeout(resetFeedback)
  try {
    await navigator.clipboard.writeText(prompt)
    copyState.value = 'copied'
    resetFeedback = setTimeout(() => {
      copyState.value = 'idle'
    }, 1600)
  }
  catch {
    copyState.value = 'failed'
  }
}
</script>

<template>
  <section :aria-label="organizeLabel">
    <PreferenceActionRow :label="organizeLabel">
      <button type="button" aria-live="polite" @click="copyPrompt">
        {{ copyState === 'copied' ? 'Copied' : 'Copy prompt' }}
      </button>
    </PreferenceActionRow>
    <label v-if="copyState === 'failed'" class="tool-field">
      Copy the prompt manually
      <textarea readonly rows="3" :value="prompt" @focus="($event.target as HTMLTextAreaElement).select()" />
    </label>
  </section>
</template>

<style scoped>
textarea { width: 100%; padding: .5rem; color: inherit; background: transparent; border: 1px solid var(--control-border-c); border-radius: 7px; font: inherit; }
</style>
