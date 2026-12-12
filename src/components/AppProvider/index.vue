<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import {
  NConfigProvider,
  NMessageProvider,
  commonDark,
  commonLight,
  darkTheme,
} from 'naive-ui'
import { useSettingStore } from '@/stores/setting'

const settingStore = useSettingStore()

watchEffect(() => {
  document.documentElement.classList.toggle('dark', settingStore.isDark)
})

watchEffect(() => {
  for (const [key, value] of Object.entries(settingStore.theme)) {
    const variable = key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
    document.documentElement.style.setProperty(`--${variable}`, value)
  }
})

defineOptions({
  name: 'AppProvider',
})

const themeOverrides = computed(() => {
  const { textColor1, textColor2, textColorBase } = settingStore.isDark ? commonDark : commonLight
  return {
    common: {
      primaryColor: textColor2,
      primaryColorHover: textColor1,
      primaryColorPressed: textColorBase,
    },
    Input: {
      boxShadowFocus: 'none',
      boxShadowFocusError: 'none',
      boxShadowFocusWarning: 'none',
    },
  }
})
</script>

<template>
  <NConfigProvider
    :theme="settingStore.isDark ? darkTheme : undefined"
    :theme-overrides="themeOverrides"
    preflight-style-disabled
    style="position: relative;"
  >
    <NMessageProvider>
      <slot />
    </NMessageProvider>
  </NConfigProvider>
</template>
