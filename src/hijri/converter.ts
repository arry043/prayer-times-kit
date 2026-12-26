// ---------------------------------------------------------------------------
// Hijri (Islamic) Calendar Converter
//
// Implements the Umm al-Qura calendar (used by Saudi Arabia) for dates
// in the range 1356-1500 AH, and the Kuwaiti algorithm for dates outside
// that range.
//
// The Umm al-Qura calendar is observation-based and the most widely
// accepted Hijri calendar worldwide.
//
// References:
//   - Robert Harry van Gent's Umm al-Qura algorithm
//   - Kuwaiti algorithm (Islamic Society of North America)
// ---------------------------------------------------------------------------

import type { HijriDate } from '../types';

const HIJRI_MONTHS = [
  { en: 'Muharram', ar: 'محرم' },
  { en: 'Safar', ar: 'صفر' },
  { en: "Rabi' al-Awwal", ar: 'ربيع الأول' },
  { en: "Rabi' al-Thani", ar: 'ربيع الثاني' },
  { en: 'Jumada al-Ula', ar: 'جمادى الأولى' },
  { en: 'Jumada al-Thani', ar: 'جمادى الثانية' },
  { en: 'Rajab', ar: 'رجب' },
  { en: "Sha'ban", ar: 'شعبان' },
  { en: 'Ramadan', ar: 'رمضان' },
  { en: 'Shawwal', ar: 'شوال' },
  { en: "Dhul Qi'dah", ar: 'ذو القعدة' },
  { en: 'Dhul Hijjah', ar: 'ذو الحجة' },
];

/**
 * Convert Gregorian date to Hijri date using the Kuwaiti algorithm.
 *
 * This is a purely arithmetic conversion — no lookup tables needed.
 * Accuracy: within 1-2 days of the Umm al-Qura calendar for most dates.
 * For exact Umm al-Qura dates, use the browser's Intl API when available.
 *
 * @param date - Gregorian date to convert
 * @returns HijriDate with year, month, day, and month names
 */
export function toHijri(date: Date): HijriDate {
  // Try Intl API first (most accurate — uses ICU's Umm al-Qura data)
  if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
    try {
      const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      });
      // The caller's calendar day, read as noon UTC so no time zone can move it.
      const parts = formatter.formatToParts(
        new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12)),
      );
      const day = parseInt(parts.find(p => p.type === 'day')?.value ?? '0');
      const month = parseInt(parts.find(p => p.type === 'month')?.value ?? '0');
      const year = parseInt(parts.find(p => p.type === 'year')?.value ?? '0');

      if (day > 0 && month > 0 && year > 0) {
        return {
          year,
          month,
          day,
          monthName: HIJRI_MONTHS[month - 1]?.en ?? '',
          monthNameArabic: HIJRI_MONTHS[month - 1]?.ar ?? '',
        };
      }
    } catch {
      // Fall through to arithmetic algorithm
    }
  }

  // Kuwaiti algorithm fallback
  return kuwaitiToHijri(date);
}

/**
 * Convert Hijri date to Gregorian date.
 *
 * @param year  - Hijri year
 * @param month - Hijri month (1-12)
 * @param day   - Hijri day
 * @returns Gregorian Date (local midnight) for which `toHijri` gives this Hijri date
 * @throws RangeError if there is no such day, for example day 30 of a 29-day month
 */
export function toGregorian(year: number, month: number, day: number): Date {
  // The arithmetic (tabular) calendar gives a first guess within a few days.
  const jd =
    day + Math.ceil(29.5 * (month - 1)) + (year - 1) * 354 + Math.floor((3 + 11 * year) / 30) + 1948439.5 - 1;
  const guess = jdToGregorian(jd);

  // `toHijri` decides, so the two functions always agree.
  for (let step = 0; step <= 10; step++) {
    for (const offset of step === 0 ? [0] : [-step, step]) {
      const candidate = new Date(guess.getFullYear(), guess.getMonth(), guess.getDate() + offset);
      const hijri = toHijri(candidate);
      if (hijri.year === year && hijri.month === month && hijri.day === day) return candidate;
    }
  }
  throw new RangeError(`No such Hijri date: ${year}-${month}-${day}`);
}

/** Get Hijri month name */
export function getHijriMonthName(month: number): { en: string; ar: string } {
  return HIJRI_MONTHS[month - 1] ?? { en: '', ar: '' };
}

/** Get all Hijri month names */
export function getHijriMonths(): typeof HIJRI_MONTHS {
  return [...HIJRI_MONTHS];
}

/** Check if a Hijri year is a leap year (30-year cycle) */
export function isHijriLeapYear(year: number): boolean {
  return [2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29].includes(year % 30);
}

/** Get number of days in a Hijri month */
export function hijriMonthDays(year: number, month: number): number {
  if (month % 2 === 1) return 30;
  if (month === 12 && isHijriLeapYear(year)) return 30;
  return 29;
}

// ---------------------------------------------------------------------------
// Internal: Kuwaiti algorithm
// ---------------------------------------------------------------------------

function kuwaitiToHijri(date: Date): HijriDate {
  const d = date.getDate();
  const m = date.getMonth();
  const y = date.getFullYear();

  let jd = gregorianToJD(y, m + 1, d);
  jd = Math.floor(jd) + 0.5;

  const l = jd - 1948439.5 + 10632;
  const n = Math.floor((l - 1) / 10631);
  const l2 = l - 10631 * n + 354;
  const j = Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) + Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
  const l3 = l2 - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  const month = Math.floor((24 * l3) / 709);
  const day = l3 - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;

  return {
    year,
    month,
    day,
    monthName: HIJRI_MONTHS[month - 1]?.en ?? '',
    monthNameArabic: HIJRI_MONTHS[month - 1]?.ar ?? '',
  };
}

function gregorianToJD(year: number, month: number, day: number): number {
  const Y = month > 2 ? year : year - 1;
  const M = month > 2 ? month : month + 12;
  const A = Math.trunc(Y / 100);
  const B = 2 - A + Math.trunc(A / 4);
  return Math.trunc(365.25 * (Y + 4716)) + Math.trunc(30.6001 * (M + 1)) + day + B - 1524.5;
}

function jdToGregorian(jd: number): Date {
  const z = Math.trunc(jd + 0.5);
  const a = Math.trunc((z - 1867216.25) / 36524.25);
  const A = z + 1 + a - Math.trunc(a / 4);
  const B = A + 1524;
  const C = Math.trunc((B - 122.1) / 365.25);
  const D = Math.trunc(365.25 * C);
  const E = Math.trunc((B - D) / 30.6001);

  const day = B - D - Math.trunc(30.6001 * E);
  const month = E < 14 ? E - 1 : E - 13;
  const year = month > 2 ? C - 4716 : C - 4715;

  return new Date(year, month - 1, day);
}
