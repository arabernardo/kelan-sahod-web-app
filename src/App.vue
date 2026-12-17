<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import HomeScreen from './components/HomeScreen.vue'
import SettingsScreen from './components/SettingsScreen.vue'
import SetupScreen from './components/SetupScreen.vue'
import Snow from './components/Snow.vue'
import { copy } from './copy'
import {
  readCachedList,
  SYNC_EVERY_MS,
} from './services/holidaySync'
import { usePaydayStore } from './stores/payday'
import { useSettingsStore } from './stores/settings'
import { useThemeStore } from './stores/theme'
import type { Schedule } from './types'
import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import type { PluginListenerHandle } from '@capacitor/core'
import {
  canRetryStorage,
  flushStorage,
  hasStorageIssue,
  retryFailedStorage,
} from './services/storage'

type Screen = 'setup' | 'home' | 'settings'

const settings = useSettingsStore()
const payday = usePaydayStore()
const theme = useThemeStore()

const screen = ref<Screen>(settings.schedule ? 'home' : 'setup')

function onSave(next: Schedule) {
  settings.saveSchedule(next)
  payday.refresh()
  screen.value = 'home'
  void payday.syncHolidays()
}

function onCancel() {
  if (settings.schedule) screen.value = 'home'
}

// Handle native Android back navigation.
let backButtonListener: PluginListenerHandle | undefined
let resumeListener: PluginListenerHandle | undefined

let isExiting = false

const isRetryingStorage = ref(false)

async function retryStorage(): Promise<void> {
  if (isRetryingStorage.value) return

  isRetryingStorage.value = true

  try {
    await retryFailedStorage()
  } finally {
    isRetryingStorage.value = false
  }
}

async function exitAndroidApp(): Promise<void> {
  if (isExiting) return

  isExiting = true

  try {
    const persisted = await flushStorage()

    if (!persisted || hasStorageIssue.value) {
      console.warn(
        '[storage] Some preferences may not be saved',
      )

      const confirmed = window.confirm(
        copy.storage.exitWarning,
      )

      if (!confirmed) return
    }

    await CapacitorApp.exitApp()
  } catch (error) {
    console.warn('[app] Failed to exit Android app', error)
  } finally {
    isExiting = false
  }
}

function handleAndroidBack() {
  if (screen.value === 'settings') {
    screen.value = settings.schedule ? 'home' : 'setup'
    return
  }

  if (screen.value === 'setup' && settings.schedule) {
    onCancel()
    return
  }

  void exitAndroidApp()
}

// Keep the countdown fresh if the page stays open past midnight or comes back from the background.
const REFRESH_EVERY_MS = 60_000
let refreshTimer: ReturnType<typeof setInterval> | undefined
let syncTimer: ReturnType<typeof setInterval> | undefined

function refreshOnForeground(): void {
  payday.refresh()

  const cached = readCachedList()

  const age = cached
    ? Date.now() - cached.fetchedAt
    : Infinity

  const needsSync =
    age < 0 ||
    age >= SYNC_EVERY_MS

  if (needsSync) {
    void payday.syncHolidays()
  }
}

const onVisible = () => {
  if (document.visibilityState === 'visible') {
    refreshOnForeground()
  }
}

const onOnline = () => {
  refreshOnForeground()
}

onMounted(async () => {
  payday.refresh()
  void payday.syncHolidays()

  refreshTimer = setInterval(
    payday.refresh,
    REFRESH_EVERY_MS,
  )

  syncTimer = setInterval(
    () => void payday.syncHolidays(),
    SYNC_EVERY_MS,
  )

  document.addEventListener(
    'visibilitychange',
    onVisible,
  )

  window.addEventListener('online', onOnline)

  if (Capacitor.getPlatform() === 'android') {
    try {
      backButtonListener =
        await CapacitorApp.addListener(
          'backButton',
          handleAndroidBack,
        )
    } catch (error) {
      console.warn(
        '[app] Failed to register back listener',
        error,
      )
    }

    try {
      resumeListener =
        await CapacitorApp.addListener(
          'resume',
          refreshOnForeground,
        )
    } catch (error) {
      console.warn(
        '[app] Failed to register resume listener',
        error,
      )
    }
  }
})

onBeforeUnmount(() => {
  clearInterval(refreshTimer)
  clearInterval(syncTimer)

  document.removeEventListener(
    'visibilitychange',
    onVisible,
  )
  window.removeEventListener('online', onOnline)

  void backButtonListener?.remove()
  void resumeListener?.remove()
})
</script>

<template>
  <main class="shell">
    <Snow v-if="theme.season" :key="theme.season" :season="theme.season" />

    <section
      v-if="hasStorageIssue"
      class="storage-warning"
      role="alert"
    >
      <strong>{{ copy.storage.title }}</strong>

      <p>{{ copy.storage.message }}</p>

      <van-button
        v-if="canRetryStorage"
        size="small"
        type="warning"
        native-type="button"
        :loading="isRetryingStorage"
        :disabled="isRetryingStorage"
        @click="retryStorage"
      >
        {{ copy.storage.retry }}
      </van-button>

      <p v-else>
        {{ copy.storage.restart }}
      </p>
    </section>

    <SetupScreen v-if="screen === 'setup'" :initial="settings.schedule" @save="onSave" @cancel="onCancel" />

    <SettingsScreen v-else-if="screen === 'settings'" @back="screen = settings.schedule ? 'home' : 'setup'" />

    <HomeScreen
      v-else-if="payday.info"
      :info="payday.info"
      :season="theme.season"
      @edit="screen = 'setup'"
      @settings="screen = 'settings'"
    />

    <div v-else class="error" role="alert">
      <p class="error__message">{{ copy.error.message }}</p>
      <van-button type="primary" round native-type="button" @click="payday.refresh()">
        {{ copy.error.retry }}
      </van-button>
    </div>
  </main>
</template>
<style scoped>
.storage-warning {
  position: relative;
  padding: 12px 16px;
  margin-bottom: 12px;
  border: 1px solid currentColor;
  border-radius: 12px;
  background: #fff3d5;
  color: #744b08;
  overflow-wrap: anywhere;
}

.storage-warning p {
  margin: 6px 0;
  font-size: 0.875rem;
  line-height: 1.5;
}

:global([data-mode='dark']) .storage-warning {
  background: #392e18;
  color: #ffe1a0;
}
</style>
