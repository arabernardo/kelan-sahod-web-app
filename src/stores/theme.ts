import { defineStore } from 'pinia'
import { computed, ref, watchEffect } from 'vue'
import { resolveMode } from '../logic/prefs'
import { usePaydayStore } from './payday'
import { useSettingsStore } from './settings'

// Light/dark and the seasonal theme. The CSS reads [data-mode] and [data-theme] on the page root.
export const useThemeStore = defineStore('theme', () => {
  const settings = useSettingsStore()
  const payday = usePaydayStore()

  const query = window.matchMedia('(prefers-color-scheme: dark)')
  const systemDark = ref(query.matches)
  query.addEventListener('change', (event) => {
    systemDark.value = event.matches
  })

  const mode = computed(() => resolveMode(settings.appearance, systemDark.value))
  /** Which seasonal theme is showing: the one for today, unless it is switched off in Settings. */
  const season = computed(() => (settings.seasonalTheme ? (payday.info?.season ?? null) : null))

  watchEffect(() => {
    const root = document.documentElement
    root.dataset.mode = mode.value
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', `only ${mode.value}`)
    root.classList.toggle('van-theme-dark', mode.value === 'dark') // Vant's own dark colors
    if (season.value) root.dataset.theme = season.value
    else delete root.dataset.theme
    root.lang = settings.language === 'tl' ? 'fil' : 'en'
  })

  return { mode, season }
})
