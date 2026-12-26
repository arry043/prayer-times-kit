// ---------------------------------------------------------------------------
// Islamic Events & Holidays
//
// All dates are in Hijri calendar. Use with toHijri() to check
// if today matches any event.
// ---------------------------------------------------------------------------

import type { IslamicEvent, HijriDate } from '../types';
import { toHijri } from './converter';

const ISLAMIC_EVENTS: IslamicEvent[] = [
  // Muharram (Month 1)
  { name: 'Islamic New Year', nameArabic: 'رأس السنة الهجرية', hijriMonth: 1, hijriDay: 1, description: 'First day of the Islamic calendar year' },
  { name: 'Ashura', nameArabic: 'عاشوراء', hijriMonth: 1, hijriDay: 10, description: '10 Muharram' },
  { name: "Tasu'a", nameArabic: 'تاسوعاء', hijriMonth: 1, hijriDay: 9, description: '9 Muharram' },

  // Safar (Month 2)

  // Rabi al-Awwal (Month 3)
  { name: 'Mawlid al-Nabi', nameArabic: 'المولد النبوي', hijriMonth: 3, hijriDay: 12, description: "12 Rabi' al-Awwal" },
  { name: 'Mawlid al-Nabi (Shia)', nameArabic: 'المولد النبوي', hijriMonth: 3, hijriDay: 17, description: "17 Rabi' al-Awwal" },

  // Rajab (Month 7)
  { name: "Isra' wal Mi'raj", nameArabic: 'الإسراء والمعراج', hijriMonth: 7, hijriDay: 27, description: '27 Rajab' },
  { name: 'First of Rajab', nameArabic: 'أول رجب', hijriMonth: 7, hijriDay: 1, description: '1 Rajab' },

  // Sha'ban (Month 8)
  { name: "Mid-Sha'ban", nameArabic: 'النصف من شعبان', hijriMonth: 8, hijriDay: 15, description: "15 Sha'ban" },

  // Ramadan (Month 9)
  { name: 'First of Ramadan', nameArabic: 'أول رمضان', hijriMonth: 9, hijriDay: 1, description: 'Beginning of the month of fasting' },
  { name: 'Laylat al-Qadr (27th)', nameArabic: 'ليلة القدر', hijriMonth: 9, hijriDay: 27, description: 'The date is not fixed. Seek it in the odd nights of the last ten.' },
  { name: 'Last 10 nights begin', nameArabic: 'العشر الأواخر', hijriMonth: 9, hijriDay: 21, description: 'The last ten nights of Ramadan' },
  { name: "I'tikaf begins", nameArabic: 'الاعتكاف', hijriMonth: 9, hijriDay: 20, description: '20 Ramadan' },

  // Shawwal (Month 10)
  { name: 'Eid al-Fitr', nameArabic: 'عيد الفطر', hijriMonth: 10, hijriDay: 1, description: 'Festival of Breaking the Fast — marks the end of Ramadan' },
  { name: 'Eid al-Fitr (Day 2)', nameArabic: 'عيد الفطر', hijriMonth: 10, hijriDay: 2, description: 'Second day of Eid al-Fitr celebrations' },
  { name: 'Eid al-Fitr (Day 3)', nameArabic: 'عيد الفطر', hijriMonth: 10, hijriDay: 3, description: 'Third day of Eid al-Fitr celebrations' },

  // Dhul Qi'dah (Month 11)

  // Dhul Hijjah (Month 12)
  { name: 'First of Dhul Hijjah', nameArabic: 'أول ذي الحجة', hijriMonth: 12, hijriDay: 1, description: '1 Dhul Hijjah' },
  { name: 'Day of Arafah', nameArabic: 'يوم عرفة', hijriMonth: 12, hijriDay: 9, description: '9 Dhul Hijjah, the day of standing at Arafah' },
  { name: 'Eid al-Adha', nameArabic: 'عيد الأضحى', hijriMonth: 12, hijriDay: 10, description: 'Festival of the Sacrifice — commemorates Ibrahim\'s willingness' },
  { name: 'Eid al-Adha (Day 2)', nameArabic: 'عيد الأضحى', hijriMonth: 12, hijriDay: 11, description: 'Days of Tashreeq — continue celebrations and remembrance' },
  { name: 'Eid al-Adha (Day 3)', nameArabic: 'عيد الأضحى', hijriMonth: 12, hijriDay: 12, description: 'Days of Tashreeq — remembrance of Allah after each prayer' },
  { name: 'Last day of Tashreeq', nameArabic: 'آخر أيام التشريق', hijriMonth: 12, hijriDay: 13, description: 'Last day of the Days of Tashreeq' },
];

/** Get all Islamic events */
export function getAllEvents(): IslamicEvent[] {
  return [...ISLAMIC_EVENTS];
}

/** Get Islamic events for a specific Hijri month */
export function getEventsForMonth(hijriMonth: number): IslamicEvent[] {
  return ISLAMIC_EVENTS.filter(e => e.hijriMonth === hijriMonth);
}

/** Get Islamic event(s) for a specific Hijri date, if any */
export function getEventsForDate(hijriDate: HijriDate): IslamicEvent[] {
  return ISLAMIC_EVENTS.filter(e => e.hijriMonth === hijriDate.month && e.hijriDay === hijriDate.day);
}

/**
 * Check if today (or a given Gregorian date) is an Islamic event.
 * Returns matching events, or empty array if none.
 */
export function getTodaysEvents(date: Date = new Date()): IslamicEvent[] {
  const hijri = toHijri(date);
  return getEventsForDate(hijri);
}

/**
 * Get upcoming Islamic events within the next N days.
 *
 * @param days    - Number of days to look ahead (default 30)
 * @param fromDate - Starting date (default today)
 */
export function getUpcomingEvents(days: number = 30, fromDate: Date = new Date()): Array<{ event: IslamicEvent; gregorianDate: Date; hijriDate: HijriDate }> {
  const results: Array<{ event: IslamicEvent; gregorianDate: Date; hijriDate: HijriDate }> = [];
  const seen = new Set<string>();

  for (let i = 0; i <= days; i++) {
    // Calendar days: adding 24 hours repeats or skips a day when clocks change.
    const checkDate = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate() + i, 12);
    const hijri = toHijri(checkDate);
    const events = getEventsForDate(hijri);

    for (const event of events) {
      const key = `${event.name}-${hijri.year}`;
      if (!seen.has(key)) {
        seen.add(key);
        results.push({ event, gregorianDate: checkDate, hijriDate: hijri });
      }
    }
  }

  return results;
}

/** 1 Shawwal, and 10 to 13 Dhul Hijjah */
function isFastingForbidden(month: number, day: number): boolean {
  return (month === 10 && day === 1) || (month === 12 && day >= 10 && day <= 13);
}

/**
 * Days of voluntary fasting in a Hijri month. A `day` of null is a note about
 * the whole month. Ramadan gives an empty list: its fast is not voluntary.
 */
export function getRecommendedFastingDays(hijriDate: HijriDate): { day: number | null; reason: string }[] {
  const days: { day: number | null; reason: string }[] = [];
  if (hijriDate.month === 9) return days;

  // Ayyam al-Beed (White Days): 13th, 14th, 15th of the other months
  days.push({ day: 13, reason: 'Ayyam al-Beed (White Days)' });
  days.push({ day: 14, reason: 'Ayyam al-Beed (White Days)' });
  days.push({ day: 15, reason: 'Ayyam al-Beed (White Days)' });

  // Month-specific
  if (hijriDate.month === 1) {
    days.push({ day: 9, reason: "Tasu'a (day before Ashura)" });
    days.push({ day: 10, reason: 'Ashura' });
  }

  if (hijriDate.month === 12) {
    days.push({ day: 1, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 2, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 3, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 4, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 5, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 6, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 7, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 8, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 9, reason: 'Day of Arafah' });
  }

  // https://hadeethenc.com/en/browse/hadith/6213
  if (hijriDate.month === 8) {
    days.push({ day: null, reason: "The Prophet (peace be upon him) fasted much in Sha'ban" });
  }

  // Fasting is not allowed on the day of Eid al-Fitr, on Eid al-Adha or on the
  // days of Tashreeq, whatever list a day came from (13 Dhul Hijjah is also a
  // white day).
  return days
    .filter(({ day }) => day === null || !isFastingForbidden(hijriDate.month, day))
    .sort((a, b) => (a.day ?? 0) - (b.day ?? 0));
}
