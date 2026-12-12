import type { Provider } from './launcher'

export interface Settings {
  defaultProvider: Provider
  locale: 'auto' | 'en' | 'zh-CN'
  theme: string
  iconStyle: string
  siteStyle: string
}

export interface Theme {
  primaryC: string
  primaryLightC: string
  siteHoverC: string
  bgC: string
  mainBgC: string
}
