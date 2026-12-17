<script setup lang="ts">
import { ref } from 'vue'
import { copy } from '../copy'
import { FEEDBACK_URL } from '../services/holidaySync'
import { useSettingsStore } from '../stores/settings'
import { Browser } from '@capacitor/browser'
import { Capacitor } from '@capacitor/core'

defineEmits<{ back: [] }>()

const settings = useSettingsStore()
const feedbackError = ref(false)
const appVersion = __APP_VERSION__

async function openFeedback() {
  feedbackError.value = false

  try {
    if (Capacitor.getPlatform() === 'android') {
      await Browser.open({
        url: FEEDBACK_URL
      })
      return
    }

    window.open(
      FEEDBACK_URL,
      '_blank',
      'noopener,noreferrer'
    )
  } catch {
    feedbackError.value = true
  }
}

const appearances = [
  { value: 'system', label: () => copy.settings.appearanceSystemLabel, hint: () => copy.settings.appearanceSystemHint },
  { value: 'light', label: () => copy.settings.appearanceLightLabel, hint: () => copy.settings.appearanceLightHint },
  { value: 'dark', label: () => copy.settings.appearanceDarkLabel, hint: () => copy.settings.appearanceDarkHint },
] as const

const languages = [
  { value: 'tl', label: () => copy.settings.tagalogLabel, hint: () => copy.settings.tagalogHint },
  { value: 'en', label: () => copy.settings.englishLabel, hint: () => copy.settings.englishHint },
] as const
</script>

<template>
  <section class="settings">
    <h1 class="settings__title">{{ copy.settings.title }}</h1>

    <van-cell-group inset :title="copy.settings.appearanceLegend">
      <van-radio-group :model-value="settings.appearance" @update:model-value="settings.chooseAppearance">
        <van-cell
          v-for="item in appearances"
          :key="item.value"
          clickable
          center
          :title="item.label()"
          :label="item.hint()"
          @click="settings.chooseAppearance(item.value)"
        >
          <template #right-icon><van-radio :name="item.value" /></template>
        </van-cell>
      </van-radio-group>
    </van-cell-group>

    <van-cell-group inset :title="copy.settings.languageLegend">
      <van-radio-group :model-value="settings.language" @update:model-value="settings.chooseLanguage">
        <van-cell
          v-for="item in languages"
          :key="item.value"
          clickable
          center
          :title="item.label()"
          :label="item.hint()"
          @click="settings.chooseLanguage(item.value)"
        >
          <template #right-icon><van-radio :name="item.value" /></template>
        </van-cell>
      </van-radio-group>
    </van-cell-group>

    <van-cell-group inset :title="copy.settings.themeTitle">
      <van-cell center :title="copy.settings.themeToggle" :label="copy.settings.themeHint">
        <template #right-icon>
          <van-switch
            :model-value="settings.seasonalTheme"
            :aria-label="copy.settings.themeToggle"
            @update:model-value="settings.setSeasonalTheme"
          />
        </template>
      </van-cell>
    </van-cell-group>

    <van-cell-group inset :title="copy.settings.feedbackTitle">
      <div class="feedback">
        <p class="feedback__text">{{ copy.settings.feedbackText }}</p>
        <van-button round plain size="small" native-type="button" @click="openFeedback">
          {{ copy.settings.feedbackButton }}
        </van-button>
        <p v-if="feedbackError" class="feedback__error" role="alert">{{ copy.settings.feedbackError }}</p>
      </div>
    </van-cell-group>

    <van-cell-group inset :title="copy.about.title">
      <van-cell :title="copy.about.appLine(appVersion)" :label="copy.about.madeBy(copy.about.author)" />
    </van-cell-group>

    <div class="settings__actions">
      <van-button type="primary" round block native-type="button" @click="$emit('back')">
        {{ copy.settings.back }}
      </van-button>
    </div>
  </section>
</template>
