// ---------------------------------------------------------------------------
// Sunnah Times — Night portions based on prayer times
// ---------------------------------------------------------------------------

import type { PrayerTimesResult, SunnahTimes } from '../types';
import { calculatePrayerTimes, type CalculateOptions } from '../prayer/calculator';
import type { Coordinates } from '../types';

/**
 * Calculate Sunnah times (middle of night, last third, tahajjud start).
 *
 * Night = sunset to tomorrow's Fajr. If that Fajr is null, so are the results.
 * Middle of the night = sunset + (night duration / 2)
 * Last third = sunset + (night duration * 2/3)
 *
 * @param coords  - Location coordinates
 * @param date    - Date to calculate for
 * @param options - Same options as calculatePrayerTimes
 */
export function calculateSunnahTimes(
  coords: Coordinates,
  date: Date,
  options?: CalculateOptions
): SunnahTimes {
  const today = calculatePrayerTimes(coords, date, options);

  // The next calendar day; adding 24 hours stays on the same day when clocks go back.
  const tomorrow = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 12);
  const tomorrowTimes = calculatePrayerTimes(coords, tomorrow, options);

  if (!tomorrowTimes.fajr) {
    return { middleOfTheNight: null, lastThirdOfTheNight: null, tahajjudStart: null };
  }

  // Night duration: sunset to tomorrow's Fajr
  const nightMs = tomorrowTimes.fajr.getTime() - today.sunset.getTime();

  return {
    middleOfTheNight: new Date(today.sunset.getTime() + nightMs / 2),
    lastThirdOfTheNight: new Date(today.sunset.getTime() + (nightMs * 2) / 3),
    tahajjudStart: new Date(today.sunset.getTime() + (nightMs * 2) / 3),
  };
}
