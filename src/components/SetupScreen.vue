<script setup lang="ts">
import { computed, ref } from 'vue'
import { copy } from '../copy'
import { isSchedule } from '../logic/payday'
import type { Schedule } from '../types'

const props = defineProps<{ initial: Schedule | null }>()
const emit = defineEmits<{ save: [schedule: Schedule]; cancel: [] }>()

const CUSTOM = 'custom'

function sameDays(a: Schedule, b: Schedule): boolean {
  return (
    (a.firstDay === b.firstDay && a.secondDay === b.secondDay) ||
    (a.firstDay === b.secondDay && a.secondDay === b.firstDay)
  )
}

// Start from what's saved: a matching preset, or Custom with the saved days.
const matchedPreset = props.initial ? copy.presets.find((p) => sameDays(p.schedule, props.initial!)) : undefined
const choice = ref<string>(matchedPreset?.id ?? (props.initial ? CUSTOM : copy.presets[0].id))
const customFirst = ref(props.initial && !matchedPreset ? String(props.initial.firstDay) : '')
const customSecond = ref(props.initial && !matchedPreset ? String(props.initial.secondDay) : '')

const isCustom = computed(() => choice.value === CUSTOM)

function customSchedule(): Schedule | null {
  if (customFirst.value === '' || customSecond.value === '') return null
  return { firstDay: Number(customFirst.value), secondDay: Number(customSecond.value) }
}

// Stay quiet until both fields are filled, then explain what's wrong.
const customError = computed(() => {
  if (!isCustom.value) return ''
  const days = customSchedule()
  if (days === null) return ''
  const inRange = (d: number) => Number.isInteger(d) && d >= 1 && d <= 31
  if (!inRange(days.firstDay) || !inRange(days.secondDay)) return copy.setup.errorRange
  if (days.firstDay === days.secondDay) return copy.setup.errorSame
  return ''
})

const canSave = computed(() => {
  if (!isCustom.value) return true
  const days = customSchedule()
  return days !== null && isSchedule(days)
})

function submit() {
  if (!canSave.value) return
  if (isCustom.value) {
    emit('save', customSchedule() as Schedule)
    return
  }
  const preset = copy.presets.find((p) => p.id === choice.value) ?? copy.presets[0]
  emit('save', { ...preset.schedule })
}
</script>

<template>
  <form class="setup" novalidate @submit.prevent="submit">
    <header class="setup__head">
      <h1 class="setup__title">{{ copy.setup.title }}</h1>
      <p class="lede">{{ copy.setup.subtitle }}</p>
    </header>

    <van-cell-group inset :title="copy.setup.question">
      <van-radio-group v-model="choice">
        <van-cell
          v-for="preset in copy.presets"
          :key="preset.id"
          clickable
          center
          :title="preset.label"
          :label="preset.hint"
          @click="choice = preset.id"
        >
          <template #right-icon><van-radio :name="preset.id" /></template>
        </van-cell>
        <van-cell
          clickable
          center
          :title="copy.setup.customLabel"
          :label="copy.setup.customHint"
          @click="choice = CUSTOM"
        >
          <template #right-icon><van-radio :name="CUSTOM" /></template>
        </van-cell>
      </van-radio-group>
    </van-cell-group>

    <van-cell-group v-if="isCustom" inset>
      <van-field
        v-model="customFirst"
        type="digit"
        maxlength="2"
        :label="copy.setup.firstDay"
        :error="customError !== ''"
      />
      <van-field
        v-model="customSecond"
        type="digit"
        maxlength="2"
        :label="copy.setup.secondDay"
        :error="customError !== ''"
        :error-message="customError"
      />
      <p class="custom__note">{{ copy.setup.customNote }}</p>
    </van-cell-group>

    <div class="setup__actions">
      <van-button type="primary" round block native-type="submit" :disabled="!canSave">
        {{ copy.setup.save }}
      </van-button>
      <van-button v-if="initial" round block plain native-type="button" @click="emit('cancel')">
        {{ copy.setup.cancel }}
      </van-button>
    </div>
  </form>
</template>
