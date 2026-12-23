export interface FormattedTranscribedHours {
  hours: string
  breakdown: string | null
}

export function formatTranscribedHours(
  durationSeconds: number,
): FormattedTranscribedHours {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return { hours: '0.0', breakdown: null }
  }

  const hours = (durationSeconds / 3600).toFixed(1)
  const totalMinutes = Math.floor(durationSeconds / 60)

  if (totalMinutes < 1) {
    return { hours, breakdown: '< 1m' }
  }

  const wholeHours = Math.floor(totalMinutes / 60)
  const remainingMinutes = totalMinutes % 60

  if (wholeHours === 0) {
    return { hours, breakdown: `${String(remainingMinutes)}m` }
  }

  if (remainingMinutes === 0) {
    return { hours, breakdown: `${String(wholeHours)}h` }
  }

  return {
    hours,
    breakdown: `${String(wholeHours)}h ${String(remainingMinutes)}m`,
  }
}
