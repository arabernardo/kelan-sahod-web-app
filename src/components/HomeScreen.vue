<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Confetti from './Confetti.vue'
import { adjustmentNote, copy, formatShortDate, language, monthName, pickMessage, weekdayName } from '../copy'
import type { PaydayInfo, Season } from '../types'

const props = defineProps<{
  info: PaydayInfo
  /** Festive theme in effect (already off when the user switched it off in Settings) */
  season?: Season | null
}>()
defineEmits<{ edit: []; settings: [] }>()

// Pick a new random message only when the number of days, the language or the season changes,
// so the text doesn't flicker on every background refresh.
const message = ref('')
watch(
  () => [props.info.daysLeft, language.value, props.season ?? null] as const,
  ([days, , season]) => {
    message.value = pickMessage(days, Math.random, language.value, season)
  },
  { immediate: true },
)

const next = computed(() => props.info.nextPayday)
const dateLine = computed(() =>
  copy.home.dateLine(weekdayName(next.value.actualWeekday), formatShortDate(next.value.actualDate)),
)
const note = computed(() => (next.value.wasAdjusted ? adjustmentNote(next.value.reasons) : ''))
const percent = computed(() => Math.round(props.info.progress * 100))
const isPayday = computed(() => props.info.daysLeft === 0)
const month = computed(() => monthName(props.info.today))
</script>

<template>
  <section class="home">
    <div class="home__main">
      <Confetti v-if="isPayday" />

      <!-- Screen readers get one clear announcement; the big number is decorative. -->
      <p class="sr-only" aria-live="polite" aria-atomic="true">
        {{ copy.home.announce(info.daysLeft, dateLine) }}
      </p>

      <p v-if="season" class="greeting">{{ copy.home.greeting[season] }}</p>

      <div class="hero" :class="{ 'hero--payday': isPayday }">
        <p v-if="isPayday" class="hero__payday" aria-hidden="true">{{ copy.home.paydayTitle }}</p>
        <template v-else>
          <p class="hero__number" aria-hidden="true">{{ info.daysLeft }}</p>
          <p class="hero__unit" aria-hidden="true">{{ copy.home.unit(info.daysLeft) }}</p>
          <p class="hero__date" aria-hidden="true">{{ dateLine }}</p>
        </template>
      </div>

      <p v-if="note" class="note">{{ note }}</p>
      <p class="message">{{ message }}</p>
    </div>

    <div class="home__side">
      <div class="progress-block">
        <van-progress
          :percentage="percent"
          :show-pivot="false"
          stroke-width="12"
          :aria-label="copy.home.progressLabel"
        />
        <p class="progress__legend">
          <span>{{ copy.home.lastPayday(formatShortDate(info.previousPayday.actualDate)) }}</span>
          <span>{{ formatShortDate(next.actualDate) }}</span>
        </p>
      </div>

      <van-cell-group inset :title="copy.home.holidaysTitle(month)">
        <template v-if="info.monthHolidays.length">
          <van-cell
            v-for="holiday in info.monthHolidays"
            :key="holiday.date"
            :class="`holiday holiday--${holiday.state}`"
            :title="holiday.name"
            :label="`${formatShortDate(holiday.date)} · ${weekdayName(holiday.weekday)}`"
          >
            <van-tag v-if="holiday.state === 'upcoming'" type="primary" round>{{ copy.home.tagUpcoming }}</van-tag>
            <van-tag v-else-if="holiday.state === 'today'" type="primary" round>{{ copy.home.tagToday }}</van-tag>
            <span v-else class="sr-only">{{ copy.home.pastLabel }}</span>
          </van-cell>
        </template>
        <van-cell v-else :title="copy.home.noHolidays(month)" />
      </van-cell-group>

      <div class="hints">
        <p v-if="info.holidayDataMissingForYear" class="hint">{{ copy.home.holidayHint }}</p>
        <p v-else-if="info.holidayListMayBeOutdated" class="hint">{{ copy.home.holidayMaybeOutdated }}</p>
        <p v-if="info.holidayListUpdated" class="hint hint--quiet">
          {{ copy.home.holidayListAsOf(formatShortDate(info.holidayListUpdated)) }}
        </p>
      </div>

      <div class="home__actions">
        <van-button round plain block native-type="button" @click="$emit('edit')">
          {{ copy.home.editSchedule }}
        </van-button>
        <van-button round plain block native-type="button" @click="$emit('settings')">
          {{ copy.home.settings }}
        </van-button>
      </div>
    </div>
  </section>
</template>
