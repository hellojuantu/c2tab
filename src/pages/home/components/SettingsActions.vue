<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="settings-actions">
    <div class="settings-actions-bar" role="group" aria-label="Settings actions">
      <slot />
      <RouterLink class="back" to="/">
        Back
      </RouterLink>
    </div>
  </div>
</template>

<style scoped>
.settings-actions {
  --settings-bar-height: calc(60px + env(safe-area-inset-bottom));
  min-height: var(--settings-bar-height);
}

.settings-actions-bar {
  position: fixed;
  z-index: 9;
  inset: auto 0 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  min-height: var(--settings-bar-height);
  padding: 0 max(16px, calc((100% - 1050px) / 2)) env(safe-area-inset-bottom);
  border-top: 1px solid color-mix(in srgb, currentColor 14%, transparent);
  background: var(--main-bg-c);
  color: var(--text-c);
  font-size: 14px;
  line-height: 1.45;
}

.back { display: inline-flex; align-items: center; min-height: 44px; }
</style>
