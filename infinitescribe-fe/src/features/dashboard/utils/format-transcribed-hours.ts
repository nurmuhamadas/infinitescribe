import {
  getActiveLocale,
  i18n,
  INTL_LOCALE_MAP,
  type AppLocale,
} from '@/lib/i18n'

export interface FormattedTranscribedHours {
  hours: string
  breakdown: string | null
}

export function formatTranscribedHours(
  durationSeconds: number,
  locale: AppLocale = getActiveLocale(),
): FormattedTranscribedHours {
  const intlLocale = INTL_LOCALE_MAP[locale]
  const hoursFormatter = new Intl.NumberFormat(intlLocale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })

  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return { hours: hoursFormatter.format(0), breakdown: null }
  }

  const hours = hoursFormatter.format(durationSeconds / 3600)
  const totalMinutes = Math.floor(durationSeconds / 60)

  if (totalMinutes < 1) {
    return {
      hours,
      breakdown: i18n.t('dashboard.metrics.durationUnderMinute', {
        lng: locale,
      }),
    }
  }

  const wholeHours = Math.floor(totalMinutes / 60)
  const remainingMinutes = totalMinutes % 60

  if (wholeHours === 0) {
    return {
      hours,
      breakdown: i18n.t('dashboard.metrics.durationMinutes', {
        lng: locale,
        minutes: remainingMinutes,
      }),
    }
  }

  if (remainingMinutes === 0) {
    return {
      hours,
      breakdown: i18n.t('dashboard.metrics.durationHours', {
        lng: locale,
        hours: wholeHours,
      }),
    }
  }

  return {
    hours,
    breakdown: i18n.t('dashboard.metrics.durationHoursMinutes', {
      lng: locale,
      hours: wholeHours,
      minutes: remainingMinutes,
    }),
  }
}
