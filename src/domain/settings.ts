import { providers } from '../types/launcher.ts'
import type { Settings, Theme } from '../types/setting'

interface SettingChoice {
  value: string
  label: string
}

type ThemeChoice = SettingChoice & { colors: Theme }
type IconChoice = SettingChoice & { style: { opacity?: string; filter?: string } }

export const themeChoices: readonly ThemeChoice[] = [
  {
    value: 'MoonWhite',
    label: 'Moon White',
    colors: {
      primaryC: '#5e5e5e',
      primaryLightC: '#777777',
      siteHoverC: '#94949430',
      bgC: '#f3f4f6',
      mainBgC: '#f3f4f6',
    },
  },
  {
    value: 'EarlySpring',
    label: 'Early Spring',
    colors: {
      primaryC: '#0d9488',
      primaryLightC: '#37a399',
      siteHoverC: '#37a39922',
      bgC: '#f3f4f6',
      mainBgC: '#f3f4f6',
    },
  },
  {
    value: 'VastOcean',
    label: 'Vast Ocean',
    colors: {
      primaryC: '#146C94',
      primaryLightC: '#1a8dc2',
      siteHoverC: '#1a8dc222',
      bgC: '#f3f4f6',
      mainBgC: '#f3f4f6',
    },
  },
  {
    value: 'EndlessDesert',
    label: 'Endless Desert',
    colors: {
      primaryC: '#bc6c25',
      primaryLightC: '#d47a2a',
      siteHoverC: '#d47a2a22',
      bgC: '#f3f4f6',
      mainBgC: '#f3f4f6',
    },
  },
]

export const iconChoices: readonly IconChoice[] = [
  { value: 'Vivid', label: 'Vivid', style: {} },
  { value: 'Plain', label: 'Plain', style: { opacity: '0.8', filter: 'saturate(64%)' } },
  { value: 'Gray', label: 'Gray', style: { opacity: '0.7', filter: 'grayscale(72%)' } },
  { value: 'None', label: 'None', style: {} },
]

export const appearanceChoices: readonly SettingChoice[] = [
  { value: 'auto', label: 'System appearance' },
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
]

const defaults: Settings = {
  theme: 'MoonWhite',
  iconStyle: 'Vivid',
  siteStyle: 'auto',
  defaultProvider: 'chatgpt',
  locale: 'auto',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function findChoice<T extends SettingChoice>(options: readonly T[], value: unknown): T | undefined {
  return options.find(option => option.value === value)
}

export function settingChoice<T extends SettingChoice>(options: readonly T[], value: string): T {
  const selected = findChoice(options, value)
  if (!selected)
    throw new Error(`Unknown settings option: ${value}`)
  return selected
}

export function normalizeSettings(raw?: unknown): Settings {
  if (!isRecord(raw))
    return { ...defaults }

  return {
    theme: findChoice(themeChoices, raw.theme)?.value ?? defaults.theme,
    iconStyle: findChoice(iconChoices, raw.iconStyle)?.value ?? defaults.iconStyle,
    siteStyle: findChoice(appearanceChoices, raw.siteStyle)?.value ?? defaults.siteStyle,
    defaultProvider: providers.find(provider => provider === raw.defaultProvider) ?? defaults.defaultProvider,
    locale: (raw.locale === 'en' || raw.locale === 'zh-CN') ? raw.locale : defaults.locale,
  }
}

export function readSyncSettings(value: unknown): Settings {
  const settings = normalizeSettings(value)
  if (!isRecord(value) || Object.entries(settings).some(([key, expected]) => value[key] !== expected))
    throw new Error('Invalid settings in sync snapshot')
  return settings
}
