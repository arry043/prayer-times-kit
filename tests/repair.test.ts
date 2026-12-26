// ---------------------------------------------------------------------------
// One block per calculation fault found on 26 December 2026. Every expected
// value is an absolute instant or a calendar day, so the results must be the
// same whatever time zone the machine is in.
// ---------------------------------------------------------------------------

import { calculatePrayerTimes } from '../src/prayer/calculator';
import { getMethodParameters, listMethods } from '../src/prayer/methods';
import { toHijri, toGregorian } from '../src/hijri/converter';
import { getRecommendedFastingDays } from '../src/hijri/events';
import { calculateSunnahTimes } from '../src/times/sunnah';
import type { CalculationMethodName, Coordinates, PrayerTimesResult } from '../src/types';

const PLACES: Record<string, Coordinates> = {
  Tromso: { latitude: 69.6492, longitude: 18.9553 },
  Longyearbyen: { latitude: 78.2232, longitude: 15.6267 },
  Oslo: { latitude: 59.9139, longitude: 10.7522 },
  Glasgow: { latitude: 55.8642, longitude: -4.2518 },
  London: { latitude: 51.5074, longitude: -0.1278 },
  Makkah: { latitude: 21.4225, longitude: 39.8262 },
  'Kuala Lumpur': { latitude: 3.139, longitude: 101.6869 },
  'Punta Arenas': { latitude: -53.1638, longitude: -70.9171 },
  Ushuaia: { latitude: -54.8019, longitude: -68.303 },
};

const METHODS: CalculationMethodName[] = listMethods().map((m) => m.name);
const NAMES = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
const iso = (d: Date | null) =>
  d === null ? 'null' : Number.isNaN(d.getTime()) ? 'Invalid' : d.toISOString().slice(0, 16);
const all = (t: PrayerTimesResult) => [...NAMES, 'sunset' as const].map((n) => `${n} ${iso(t[n])}`).join(', ');

/**
 * Problems in a run of consecutive days: invalid Dates, a blank sunrise, Dhuhr or
 * sunset, wrong order among the times that exist, Isha not before the next Fajr.
 */
function problems(coords: Coordinates, method: CalculationMethodName, year: number): string[] {
  const found: string[] = [];
  let previous: PrayerTimesResult | undefined;
  for (let day = 1; day <= 366; day++) {
    const date = new Date(year, 0, day, 12);
    const t = calculatePrayerTimes(coords, date, { method });
    const label = `${date.getMonth() + 1}-${date.getDate()}`;
    for (const n of [...NAMES, 'sunset' as const]) {
      const time = t[n];
      if (time && Number.isNaN(time.getTime())) found.push(`${label} ${n} invalid`);
      if (!time && !['fajr', 'asr', 'isha'].includes(n)) found.push(`${label} ${n} blank`);
    }
    const present = NAMES.filter((n) => t[n]);
    for (let i = 1; i < present.length; i++) {
      if (!(t[present[i - 1]]! < t[present[i]]!)) found.push(`${label} ${present[i - 1]} >= ${present[i]}`);
    }
    if (previous?.isha && t.fajr && !(previous.isha < t.fajr)) found.push(`${label} last isha >= fajr`);
    previous = t;
  }
  return found;
}

describe('every day of 2026: no invalid Date, and the times that exist are in order', () => {
  for (const [place, coords] of Object.entries(PLACES)) {
    test(`${place}, all methods`, () => {
      const bad: string[] = [];
      for (const method of METHODS.filter((m) => m !== 'Custom')) {
        const p = problems(coords, method, 2026);
        if (p.length) bad.push(`${method}: ${p.length} (${p.slice(0, 3).join('; ')})`);
      }
      expect(bad).toEqual([]);
    }, 60000);
  }
});

describe('estimates are marked', () => {
  test('a normal day has none', () => {
    expect(calculatePrayerTimes(PLACES.London, new Date(2026, 0, 15)).estimated).toEqual({});
  });

  test('London in June: Fajr and Isha by one seventh of the night', () => {
    const t = calculatePrayerTimes(PLACES.London, new Date(2026, 5, 21));
    expect(t.estimated).toEqual({ fajr: 'seventh-of-the-night', isha: 'seventh-of-the-night' });
  });

  test('Tromso in midsummer: the whole day is from latitude 45', () => {
    const t = calculatePrayerTimes(PLACES.Tromso, new Date(2026, 5, 21));
    for (const n of [...NAMES, 'sunset' as const]) expect(t.estimated[n]).toBe('latitude-45');
    const at45 = calculatePrayerTimes({ latitude: 45, longitude: PLACES.Tromso.longitude }, new Date(2026, 5, 21));
    expect(all(t)).toBe(all(at45));
  });

  test('Ushuaia in December uses the same rule as the north at that latitude', () => {
    const t = calculatePrayerTimes(PLACES.Ushuaia, new Date(2026, 11, 21));
    expect(t.estimated).toEqual({ fajr: 'seventh-of-the-night', isha: 'seventh-of-the-night' });
  });

  test('a user adjustment does not turn a normal day into an estimate', () => {
    const t = calculatePrayerTimes(PLACES.London, new Date(2026, 0, 15), { adjustments: { fajr: 600 } });
    expect(t.estimated).toEqual({});
  });
});

describe('only the calendar day matters', () => {
  const at = (h: number, min = 0) => calculatePrayerTimes(PLACES.London, new Date(2026, 9, 25, h, min));

  test('London, 25 October 2026 (clocks change): midnight, noon and late evening agree', () => {
    expect(all(at(0))).toBe(all(at(12)));
    expect(all(at(23, 59))).toBe(all(at(12)));
    expect(iso(at(0).isha)).toBe('2026-10-25T18:32');
  });

  test('every day of 2026 gives the same times at 00:00, 12:00 and 23:59', () => {
    const bad: string[] = [];
    for (const method of ['MuslimWorldLeague', 'MoonsightingCommittee'] as const) {
      for (let day = 1; day <= 365; day++) {
        const run = (h: number, m: number) => all(calculatePrayerTimes(PLACES.London, new Date(2026, 0, day, h, m), { method }));
        const noon = run(12, 0);
        if (run(0, 0) !== noon || run(23, 59) !== noon) bad.push(`${method} day ${day}`);
      }
    }
    expect(bad).toEqual([]);
  });

  test('night portions on the night the clocks change', () => {
    const night = (h: number) => calculateSunnahTimes(PLACES.London, new Date(2026, 9, 25, h));
    expect(night(0).middleOfTheNight).not.toBeNull();
    expect(iso(night(0).middleOfTheNight)).toBe(iso(night(12).middleOfTheNight));
  });
});

describe('toGregorian is the inverse of toHijri', () => {
  test('every day of 1440 to 1455 AH', () => {
    const bad: string[] = [];
    let days = 0;
    for (let i = 0; ; i++) {
      const date = new Date(2018, 0, 1 + i, 12);
      const h = toHijri(date);
      if (h.year < 1440) continue;
      if (h.year > 1455) break;
      days++;
      const back = toGregorian(h.year, h.month, h.day);
      if (back.toDateString() !== date.toDateString()) bad.push(`${h.year}-${h.month}-${h.day}: ${back.toDateString()}`);
    }
    expect(days).toBeGreaterThan(16 * 353);
    expect(bad.slice(0, 5)).toEqual([]);
  }, 60000);

  test('1 Ramadan 1447 is in February 2026', () => {
    const d = toGregorian(1447, 9, 1);
    expect([d.getFullYear(), d.getMonth()]).toEqual([2026, 1]);
  });

  test('a day that does not exist is refused', () => {
    expect(() => toGregorian(1447, 9, 31)).toThrow(RangeError);
    expect(() => toGregorian(1447, 13, 1)).toThrow(RangeError);
  });
});

describe('no fast is suggested on an Eid or a day of Tashreeq', () => {
  const forbidden = (month: number, day: number) => (month === 10 && day === 1) || (month === 12 && day >= 10 && day <= 13);

  test('every month, with a Hijri adjustment of -2 to +2', () => {
    const bad = new Set<string>();
    for (const adjust of [-2, -1, 0, 1, 2]) {
      for (let i = 0; i < 365 * 3; i++) {
        const hijri = toHijri(new Date(2025, 0, 1 + i + adjust, 12));
        for (const { day, reason } of getRecommendedFastingDays(hijri)) {
          if (day !== null && forbidden(hijri.month, day)) bad.add(`${hijri.month}/${day} ${reason}`);
        }
      }
    }
    expect([...bad]).toEqual([]);
  });

  test('Arafah, Ashura and the other white days are still suggested', () => {
    const days = (month: number) =>
      getRecommendedFastingDays({ year: 1447, month, day: 1, monthName: '', monthNameArabic: '' }).map((d) => d.day);
    expect(days(12)).toContain(9);
    expect(days(12)).toEqual(expect.arrayContaining([14, 15]));
    expect(days(1)).toEqual(expect.arrayContaining([9, 10, 13, 14, 15]));
    expect(days(10)).toEqual([13, 14, 15]);
  });
});

describe('JAKIM', () => {
  test('Fajr is 18 degrees (Mufti of Selangor, 3 July 2025), Isha stays 18', () => {
    const p = getMethodParameters('JAKIM');
    expect([p.fajrAngle, p.ishaAngle]).toEqual([18, 18]);
    expect(listMethods().find((m) => m.name === 'JAKIM')?.fajrAngle).toBe(18);
  });
});
