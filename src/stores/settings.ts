import { defineStore } from 'pinia'
import { ref } from 'vue'
import { setLanguage } from '../copy'
import { isSchedule } from '../logic/payday'
import { parseAppearance, parseLanguage, parseSeasonalTheme } from '../logic/prefs'
import { readSaved, writeSaved } from '../services/storage'
import type { Appearance, Language, Schedule } from '../types'

export const useSettingsStore = defineStore('settings', () => {
  const saved = readSaved('schedule')
  const schedule = ref<Schedule | null>(isSchedule(saved) ? saved : null)
  const language = ref<Language>(parseLanguage(readSaved('language')))
  const appearance = ref<Appearance>(parseAppearance(readSaved('appearance')))
  const seasonalTheme = ref<boolean>(parseSeasonalTheme(readSaved('seasonalTheme')))

  setLanguage(language.value)

  function saveSchedule(next: Schedule): void {
    schedule.value = next
    writeSaved('schedule', next)
  }

  function chooseLanguage(next: Language): void {
    language.value = next
    setLanguage(next)
    writeSaved('language', next)
  }

  function chooseAppearance(next: Appearance): void {
    appearance.value = next
    writeSaved('appearance', next)
  }

  function setSeasonalTheme(on: boolean): void {
    seasonalTheme.value = on
    writeSaved('seasonalTheme', on)
  }

  return { schedule, language, appearance, seasonalTheme, saveSchedule, chooseLanguage, chooseAppearance, setSeasonalTheme }
})
