import { defineStore } from 'pinia'
import { ref } from 'vue'
import { todayFor } from '../logic/clock'
import { computePaydayInfo } from '../logic/info'
import { downloadHolidays, isVerified, readCachedList } from '../services/holidaySync'
import type { PaydayInfo } from '../types'
import { useSettingsStore } from './settings'

export const usePaydayStore = defineStore('payday', () => {
  const info = ref<PaydayInfo | null>(null)
  const failed = ref(false)

  let isSyncing = false

  /** Recomputes from the saved schedule and today. Cheap, so it runs on a timer and on focus. */
  function refresh(): void {
    const { schedule } = useSettingsStore()
    if (schedule === null) {
      info.value = null
      return
    }
    try {
      const cached = readCachedList()
      info.value = computePaydayInfo({
        schedule,
        today: todayFor(
          new Date(),
          window.location.search,
          import.meta.env.DEV,
        ),
        downloadedJson: cached?.text ?? null,
        verifiedRecently: isVerified(cached, Date.now()),
      })
      failed.value = false
    } catch (error) {
      console.error(error)
      failed.value = true
    }
  }
  
  async function syncHolidays(): Promise<void> {
    if (isSyncing) return

    isSyncing = true

    try {
      if (await downloadHolidays()) {
        refresh()
      }
    } catch (error) {
      console.warn(
        '[holidays] Synchronization failed',
        error,
      )
    } finally {
      isSyncing = false
    }
  }

  return { info, failed, refresh, syncHolidays }
})
