// ---------------------------------------------------------------------------
// Fasting Times (Fajr & Iftar)
//
// The fast is counted from Fajr: eating is allowed until Fajr
// (https://hadeethenc.com/en/browse/hadith/3015).
//
// Imsak is an optional caution margin before Fajr. It is off unless asked for.
//
// Iftar: time to break fast = Maghrib time
// ---------------------------------------------------------------------------

import type { PrayerTimesResult, FastingTimes } from '../types';

/**
 * Calculate fasting times.
 *
 * @param prayerTimes   - Prayer times for the day
 * @param imsakOffset   - Optional caution margin in minutes before Fajr. Without it, imsak is null.
 * @returns FastingTimes with fajr, imsak, iftar and the estimate marks
 */
export function calculateFastingTimes(
  prayerTimes: PrayerTimesResult,
  imsakOffset?: number
): FastingTimes {
  const { fajr, maghrib, estimated } = prayerTimes;
  return {
    fajr,
    imsak: fajr && imsakOffset !== undefined ? new Date(fajr.getTime() - imsakOffset * 60000) : null,
    iftar: maghrib,
    estimated: {
      ...(estimated.fajr && { fajr: estimated.fajr }),
      ...(estimated.maghrib && { iftar: estimated.maghrib }),
    },
  };
}

/**
 * Get fasting duration for the day, from Fajr to Iftar, or null if Fajr is null.
 */
export function fastingDuration(fastingTimes: FastingTimes): { hours: number; minutes: number; totalMinutes: number } | null {
  if (!fastingTimes.fajr) return null;
  const totalMs = fastingTimes.iftar.getTime() - fastingTimes.fajr.getTime();
  const totalMinutes = Math.floor(totalMs / 60000);
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
    totalMinutes,
  };
}
