// ---------------------------------------------------------------------------
// Prayer Time Calculator
//
// Core engine that computes all prayer times for a given date and location.
// Supports 22+ calculation methods, elevation correction, high latitude
// rules, and an estimate, marked as one, where a day cannot be worked out.
//
// Based on Jean Meeus "Astronomical Algorithms" with improvements:
//   - Elevation-based sunrise/sunset correction
//   - More calculation methods than any other library
//   - Clean TypeScript types
// ---------------------------------------------------------------------------

import type {
  Coordinates,
  CalculationParameters,
  CalculationMethodName,
  PrayerTimesResult,
  PrayerName,
  Madhab,
  HighLatitudeRule,
  PrayerAdjustments,
  Rounding,
  EstimateRule,
} from '../types';
import { computeSolarTime, seasonAdjustedMorningTwilight, seasonAdjustedEveningTwilight } from '../astronomy/solar';
import { dayOfYear } from '../astronomy/julian';
import { getMethodParameters, nightPortions, shadowLength } from './methods';

// ---------------------------------------------------------------------------
// Time component utilities
// ---------------------------------------------------------------------------

/** Convert hours (decimal, UT) to a Date in the given year/month/day */
function hoursToDate(hours: number, year: number, month: number, day: number): Date {
  if (isNaN(hours)) return new Date(NaN);

  // hours is in UT — convert to components
  const h = Math.floor(hours);
  const remainMinutes = (hours - h) * 60;
  const m = Math.floor(remainMinutes);
  const remainSeconds = (remainMinutes - m) * 60;
  const s = Math.floor(remainSeconds);

  return new Date(Date.UTC(year, month, day, h, m, s));
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function addSeconds(date: Date, seconds: number): Date {
  return new Date(date.getTime() + seconds * 1000);
}

function isValidDate(date: Date): boolean {
  return date instanceof Date && !isNaN(date.getTime());
}

/** Round a Date to the nearest minute, up, or not at all */
function roundMinute(date: Date, rounding: Rounding): Date {
  if (!isValidDate(date)) return date;
  if (rounding === 'none') return date;

  const seconds = date.getUTCSeconds();
  const ms = date.getUTCMilliseconds();
  const d = new Date(date.getTime() - seconds * 1000 - ms);

  if (rounding === 'up' && (seconds > 0 || ms > 0)) {
    return new Date(d.getTime() + 60000);
  }
  // nearest
  if (seconds >= 30) {
    return new Date(d.getTime() + 60000);
  }
  return d;
}

// ---------------------------------------------------------------------------
// High latitudes
// ---------------------------------------------------------------------------

// These are the rules of the deen.in app, brought over with their reasons.
//
// Above 48 degrees, astronomical twilight can last all night in summer. With the
// middle-of-the-night cap, Isha and Fajr then land on the same instant, so one
// seventh of the night is used there. The distance from the equator decides, so
// that the far south gets the same rule as the north at the same latitude.
const SEVENTH_OF_THE_NIGHT_ABOVE = 48;

// Where the day cannot be worked out at the place itself (the sun does not rise
// or set, or the times would come out of order), the whole day is taken from the
// same longitude at 45 degrees in the same hemisphere, on the same date, with
// the same method. 45 degrees is the reference latitude attributed to the
// Muslim World League Fiqh Council, ninth session.
const POLAR_REFERENCE_LATITUDE = 45;

function recommendedHighLatitudeRule(latitude: number): HighLatitudeRule {
  return Math.abs(latitude) > SEVENTH_OF_THE_NIGHT_ABOVE ? 'seventh-of-the-night' : 'middle-of-the-night';
}

/** Noon on the caller's calendar day, `offset` days later. Time of day and clock changes drop out here. */
function calendarDay(date: Date, offset = 0): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12);
}

// ---------------------------------------------------------------------------
// One day at one place
// ---------------------------------------------------------------------------

type Estimates = Partial<Record<PrayerName, EstimateRule>>;

interface SolvedDay {
  /** Times with the method's own minute adjustments, before the user's and before rounding */
  times: Record<PrayerName, Date>;
  estimated: Estimates;
}

/** `day` must come from `calendarDay`. Times that cannot be worked out are invalid Dates. */
function solveDay(
  coords: Coordinates,
  day: Date,
  params: CalculationParameters,
  rule: HighLatitudeRule
): SolvedDay {
  const elevation = coords.elevation ?? 0;
  const year = day.getFullYear();
  const month = day.getMonth();
  const dayOfMonth = day.getDate();
  const ruled: CalculationParameters = { ...params, highLatitudeRule: rule };
  const estimated: Estimates = {};

  const solarTime = computeSolarTime(day, coords.latitude, coords.longitude, elevation);

  const dhuhrTime = hoursToDate(solarTime.transit, year, month, dayOfMonth);
  const sunriseTime = hoursToDate(solarTime.sunrise, year, month, dayOfMonth);
  const sunsetTime = hoursToDate(solarTime.sunset, year, month, dayOfMonth);
  const asrTime = hoursToDate(solarTime.afternoon(shadowLength(params.madhab)), year, month, dayOfMonth);

  // Tomorrow's sunrise (needed for night duration)
  const tomorrow = calendarDay(day, 1);
  const tomorrowSolar = computeSolarTime(tomorrow, coords.latitude, coords.longitude, elevation);
  const tomorrowSunrise = hoursToDate(tomorrowSolar.sunrise, tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());

  // Night duration in seconds
  const night = (tomorrowSunrise.getTime() - sunsetTime.getTime()) / 1000;
  const moonsighting = params.method === 'MoonsightingCommittee';

  // --- Fajr ---
  let fajrTime = hoursToDate(solarTime.hourAngle(-1 * params.fajrAngle, false), year, month, dayOfMonth);
  const fajrAngleReached = isValidDate(fajrTime);

  // MoonsightingCommittee high latitude special case
  if (moonsighting && coords.latitude >= 55) {
    fajrTime = addSeconds(sunriseTime, -night / 7);
    if (!fajrAngleReached) estimated.fajr = 'seventh-of-the-night';
  }

  // Safe Fajr bound (high latitude protection)
  const safeFajr = moonsighting
    ? seasonAdjustedMorningTwilight(coords.latitude, dayOfYear(day), year, sunriseTime)
    : addSeconds(sunriseTime, -(nightPortions(ruled).fajr * night));

  if (!isValidDate(fajrTime) || safeFajr > fajrTime) {
    fajrTime = safeFajr;
    // The season bound is part of the Moonsighting Committee method at every
    // latitude, so it is only an estimate when the angle is never reached.
    if (!moonsighting) estimated.fajr = rule;
    else if (!fajrAngleReached) estimated.fajr = 'season-adjusted-twilight';
  }

  // --- Isha ---
  let ishaTime: Date;
  if (params.ishaInterval > 0) {
    ishaTime = addMinutes(sunsetTime, params.ishaInterval);
  } else {
    ishaTime = hoursToDate(solarTime.hourAngle(-1 * params.ishaAngle, true), year, month, dayOfMonth);
    const ishaAngleReached = isValidDate(ishaTime);

    // MoonsightingCommittee high latitude special case
    if (moonsighting && coords.latitude >= 55) {
      ishaTime = addSeconds(sunsetTime, night / 7);
      if (!ishaAngleReached) estimated.isha = 'seventh-of-the-night';
    }

    // Safe Isha bound
    const safeIsha = moonsighting
      ? seasonAdjustedEveningTwilight(coords.latitude, dayOfYear(day), year, sunsetTime, params.shafaq)
      : addSeconds(sunsetTime, nightPortions(ruled).isha * night);

    if (!isValidDate(ishaTime) || safeIsha < ishaTime) {
      ishaTime = safeIsha;
      if (!moonsighting) estimated.isha = rule;
      else if (!ishaAngleReached) estimated.isha = 'season-adjusted-twilight';
    }
  }

  // --- Maghrib ---
  let maghribTime = sunsetTime;
  if (params.maghribAngle > 0) {
    const angleBasedMaghrib = hoursToDate(solarTime.hourAngle(-1 * params.maghribAngle, true), year, month, dayOfMonth);
    if (isValidDate(angleBasedMaghrib) && sunsetTime < angleBasedMaghrib && ishaTime > angleBasedMaghrib) {
      maghribTime = angleBasedMaghrib;
    }
  }

  const own = params.methodAdjustments;
  return {
    times: {
      fajr: addMinutes(fajrTime, own.fajr),
      sunrise: addMinutes(sunriseTime, own.sunrise),
      dhuhr: addMinutes(dhuhrTime, own.dhuhr),
      asr: addMinutes(asrTime, own.asr),
      sunset: sunsetTime,
      maghrib: addMinutes(maghribTime, own.maghrib),
      isha: addMinutes(ishaTime, own.isha),
    },
    estimated,
  };
}

/** All times exist, in order as they will be shown (rounded), inside one day. */
function isFullDay({ times }: SolvedDay, rounding: Rounding): boolean {
  const [fajr, sunrise, dhuhr, asr, sunset, maghrib, isha] = (
    ['fajr', 'sunrise', 'dhuhr', 'asr', 'sunset', 'maghrib', 'isha'] as const
  ).map((name) => roundMinute(times[name], rounding));
  const order = [fajr, sunrise, dhuhr, asr, maghrib, isha];
  return (
    isValidDate(sunset) &&
    order.every((t, i) => isValidDate(t) && (i === 0 || order[i - 1] < t)) &&
    isha.getTime() - fajr.getTime() < 24 * 3600 * 1000
  );
}

/** The day as published: from the place itself, or from latitude 45 where the place has no full day. */
function dayFor(
  coords: Coordinates,
  day: Date,
  params: CalculationParameters,
  override: HighLatitudeRule | undefined
): SolvedDay {
  const rule = override ?? recommendedHighLatitudeRule(coords.latitude);
  const reference: Coordinates = {
    latitude: coords.latitude < 0 ? -POLAR_REFERENCE_LATITUDE : POLAR_REFERENCE_LATITUDE,
    longitude: coords.longitude,
  };
  const referenceRule = override ?? recommendedHighLatitudeRule(reference.latitude);

  const local = solveDay(coords, day, params, rule);
  if (isFullDay(local, params.rounding)) {
    // Isha must also come before the next Fajr. A fixed Isha interval can run
    // past it where the summer night is very short.
    const next = solveDay(coords, calendarDay(day, 1), params, rule);
    const nextFajr = isFullDay(next, params.rounding)
      ? next.times.fajr
      : solveDay(reference, calendarDay(day, 1), params, referenceRule).times.fajr;
    // Below the reference latitude there is nowhere better to take the day from.
    const inTime = roundMinute(local.times.isha, params.rounding) < roundMinute(nextFajr, params.rounding);
    if (inTime || Math.abs(coords.latitude) <= POLAR_REFERENCE_LATITUDE) return local;
  } else if (Math.abs(coords.latitude) <= POLAR_REFERENCE_LATITUDE) {
    return local;
  }

  const borrowed = solveDay(reference, day, params, referenceRule);
  const estimated: Estimates = {};
  for (const name of Object.keys(borrowed.times) as PrayerName[]) estimated[name] = 'latitude-45';
  return { times: borrowed.times, estimated };
}

// ---------------------------------------------------------------------------
// Main calculation function
// ---------------------------------------------------------------------------

export interface CalculateOptions {
  /** Calculation method */
  method?: CalculationMethodName;
  /** Madhab for Asr (default: 'shafi') */
  madhab?: Madhab;
  /**
   * High latitude rule. Default: 'seventh-of-the-night' more than 48 degrees
   * from the equator, north or south, otherwise 'middle-of-the-night'.
   */
  highLatitudeRule?: HighLatitudeRule;
  /** Manual minute adjustments per prayer */
  adjustments?: Partial<PrayerAdjustments>;
  /** Rounding mode (default: 'nearest') */
  rounding?: Rounding;
  /** Custom Fajr angle (only used with 'Custom' method) */
  fajrAngle?: number;
  /** Custom Isha angle (only used with 'Custom' method) */
  ishaAngle?: number;
  /** Custom Isha interval in minutes (only used with 'Custom' method) */
  ishaInterval?: number;
}

/**
 * Calculate all prayer times for a given date and location.
 *
 * @param coords  - Latitude, longitude, and optional elevation in meters
 * @param date    - The date to calculate for
 * @param options - Calculation method, madhab, adjustments, etc.
 * @returns PrayerTimesResult with all prayer times and helper methods
 *
 * @example
 * ```ts
 * import { calculatePrayerTimes } from 'deen-prayer';
 *
 * const times = calculatePrayerTimes(
 *   { latitude: 21.4225, longitude: 39.8262, elevation: 277 },
 *   new Date(),
 *   { method: 'UmmAlQura' }
 * );
 *
 * console.log(times.fajr);    // Date
 * console.log(times.dhuhr);   // Date
 * console.log(times.nextPrayer()); // 'asr'
 * ```
 */
export function calculatePrayerTimes(
  coords: Coordinates,
  date: Date,
  options: CalculateOptions = {}
): PrayerTimesResult {
  const methodName = options.method ?? 'MuslimWorldLeague';
  const params = getMethodParameters(methodName);

  // Apply user overrides
  if (options.madhab) params.madhab = options.madhab;
  if (options.rounding) params.rounding = options.rounding;

  // Custom method angles
  if (methodName === 'Custom') {
    if (options.fajrAngle !== undefined) params.fajrAngle = options.fajrAngle;
    if (options.ishaAngle !== undefined) params.ishaAngle = options.ishaAngle;
    if (options.ishaInterval !== undefined) params.ishaInterval = options.ishaInterval;
  }

  // Merge user adjustments
  if (options.adjustments) {
    for (const key of Object.keys(options.adjustments) as (keyof PrayerAdjustments)[]) {
      if (options.adjustments[key] !== undefined) {
        params.adjustments[key] = options.adjustments[key]!;
      }
    }
  }

  // The result depends on the caller's calendar day only, never on the time of day.
  const solved = dayFor(coords, calendarDay(date), params, options.highLatitudeRule);

  // --- User adjustments, then rounding ---
  const adjust = params.adjustments;
  const rnd = params.rounding;
  const { times, estimated } = solved;

  const fajr = roundMinute(addMinutes(times.fajr, adjust.fajr), rnd);
  const sunrise = roundMinute(addMinutes(times.sunrise, adjust.sunrise), rnd);
  const dhuhr = roundMinute(addMinutes(times.dhuhr, adjust.dhuhr), rnd);
  const asr = roundMinute(addMinutes(times.asr, adjust.asr), rnd);
  const sunset = roundMinute(times.sunset, rnd);
  const maghrib = roundMinute(addMinutes(times.maghrib, adjust.maghrib), rnd);
  const isha = roundMinute(addMinutes(times.isha, adjust.isha), rnd);

  return {
    date,
    coordinates: coords,
    method: methodName,
    fajr,
    sunrise,
    dhuhr,
    asr,
    sunset,
    maghrib,
    isha,
    estimated,

    currentPrayer(now: Date = new Date()): PrayerName | 'none' {
      if (now >= isha) return 'isha';
      if (now >= maghrib) return 'maghrib';
      if (now >= asr) return 'asr';
      if (now >= dhuhr) return 'dhuhr';
      if (now >= sunrise) return 'sunrise';
      if (now >= fajr) return 'fajr';
      return 'none';
    },

    nextPrayer(now: Date = new Date()): PrayerName | 'none' {
      if (now >= isha) return 'none';
      if (now >= maghrib) return 'isha';
      if (now >= asr) return 'maghrib';
      if (now >= dhuhr) return 'asr';
      if (now >= sunrise) return 'dhuhr';
      if (now >= fajr) return 'sunrise';
      return 'fajr';
    },

    timeForPrayer(prayer: PrayerName): Date {
      const map: Record<PrayerName, Date> = { fajr, sunrise, dhuhr, asr, sunset, maghrib, isha };
      return map[prayer];
    },
  };
}
