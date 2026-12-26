// ---------------------------------------------------------------------------
// Faults found by the religious-content review. Dates are calendar days and
// expected values are relations or absolute instants, so the results do not
// depend on the machine's time zone.
// ---------------------------------------------------------------------------

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { calculatePrayerTimes } from '../src/prayer/calculator';
import { calculateSunnahTimes } from '../src/times/sunnah';
import { calculateFastingTimes, fastingDuration } from '../src/times/fasting';
import { calculateMakruhTimes, isMakruhTime } from '../src/times/makruh';
import { formatPrayerTime, formatTimeUntil } from '../src/format';
import { hijriMonthDays, toGregorian, toHijri } from '../src/hijri/converter';
import { getAllEvents, getRecommendedFastingDays } from '../src/hijri/events';

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);
const TROMSO = { latitude: 69.6492, longitude: 18.9553 };
const SVALBARD = { latitude: 78.2232, longitude: 15.6267 };
const NORTH_65 = { latitude: 65.5, longitude: 25.5 };
const ZURICH = { latitude: 47.3769, longitude: 8.5417 };
const MAKKAH = { latitude: 21.4225, longitude: 39.8262 };
const minutes = (a: Date | null, b: Date | null) => (b!.getTime() - a!.getTime()) / 60000;

describe('high latitudes: only what is missing changes', () => {
  const june = () => calculatePrayerTimes(NORTH_65, day(2026, 6, 21), { method: 'UmmAlQura' });

  test('about 65 N in June, Umm al-Qura: sunrise, sunset and iftar are the real ones', () => {
    const t = june();
    // Method has no offsets, so these are the sun's own times, as in any other method.
    const other = calculatePrayerTimes(NORTH_65, day(2026, 6, 21), { method: 'Kuwait' });
    for (const n of ['sunrise', 'dhuhr', 'asr', 'sunset', 'maghrib'] as const) expect(t.estimated[n]).toBeUndefined();
    expect(t.sunset.toISOString()).toBe(other.sunset.toISOString());
    expect(minutes(t.sunrise, t.sunset)).toBeGreaterThan(21 * 60);
    expect(calculateFastingTimes(t).iftar).toBe(t.maghrib);
  });

  test('Isha that would reach the next Fajr is null; Fajr stays, marked as an estimate', () => {
    const t = june();
    expect(t.isha).toBeNull();
    expect(t.fajr).not.toBeNull();
    expect(t.fajr!.getTime()).toBeLessThan(t.sunrise.getTime());
    expect(Object.keys(t.estimated)).toEqual(['fajr']);
    expect(t.timeForPrayer('isha')).toBeNull();
  });

  test('a day with sunrise and sunset but no Asr keeps them and leaves Asr null', () => {
    const t = calculatePrayerTimes(TROMSO, day(2026, 1, 16));
    expect(t.asr).toBeNull();
    expect(t.estimated.sunrise).toBeUndefined();
    expect(t.estimated.maghrib).toBeUndefined();
    expect(minutes(t.sunrise, t.sunset)).toBeLessThan(4 * 60);
  });

  test('a Fajr after sunrise is null (Tromso, Turkey, 17 May 2027)', () => {
    const t = calculatePrayerTimes(TROMSO, day(2027, 5, 17), { method: 'Turkey' });
    expect(t.fajr).toBeNull();
    expect(t.estimated.sunrise).toBeUndefined();
  });

  test('an Isha before Maghrib is null (Svalbard, Tehran, 15 September 2027)', () => {
    const t = calculatePrayerTimes(SVALBARD, day(2027, 9, 15), { method: 'Tehran' });
    expect(t.isha).toBeNull();
    expect(t.maghrib).not.toBeNull();
  });

  test('helpers skip or pass on a null time', () => {
    const t = june();
    const evening = new Date(t.maghrib.getTime() + 60000);
    expect(t.currentPrayer(evening)).toBe('maghrib');
    expect(t.nextPrayer(evening)).toBe('none');
    expect(t.nextPrayer(new Date(t.sunrise.getTime() - 60000))).toBe('dhuhr');
    expect(formatPrayerTime(t.isha)).toBe('--:--');
    expect(formatTimeUntil(t.isha)).toBe('--:--');
    expect(isMakruhTime(evening, calculateMakruhTimes(t))).toBeNull();
    // The fast still has its start, marked as an estimate.
    const fast = calculateFastingTimes(t);
    expect(fast.fajr).toEqual(t.fajr);
    expect(fast.estimated.fajr).toBeDefined();
    expect(fastingDuration(fast)).not.toBeNull();
  });

  test('helpers pass on a null Fajr (Tromso, Turkey, 17 May 2027)', () => {
    const t = calculatePrayerTimes(TROMSO, day(2027, 5, 17), { method: 'Turkey' });
    expect(calculateMakruhTimes(t).afterFajr).toBeNull();
    const fast = calculateFastingTimes(t, 10);
    expect([fast.fajr, fast.imsak, fastingDuration(fast)]).toEqual([null, null, null]);
    expect(calculateSunnahTimes(TROMSO, day(2027, 5, 16), { method: 'Turkey' })).toEqual({
      middleOfTheNight: null,
      lastThirdOfTheNight: null,
      tahajjudStart: null,
    });
  });

  test('nextPrayer never returns sunrise', () => {
    const t = calculatePrayerTimes(MAKKAH, day(2026, 1, 15));
    expect(t.nextPrayer(new Date(t.fajr!.getTime() + 60000))).toBe('dhuhr');
  });
});

describe('night portions', () => {
  test('Zurich, 21 June: the last third starts before Fajr', () => {
    const night = calculateSunnahTimes(ZURICH, day(2026, 6, 21));
    const next = calculatePrayerTimes(ZURICH, day(2026, 6, 22));
    const today = calculatePrayerTimes(ZURICH, day(2026, 6, 21));
    expect(night.tahajjudStart!.getTime()).toBeLessThan(next.fajr!.getTime());
    expect(minutes(today.sunset, night.middleOfTheNight)).toBeCloseTo(minutes(today.sunset, next.fajr) / 2, 3);
  });
});

describe('fasting', () => {
  test('the fast is counted from Fajr; Imsak only when asked for', () => {
    const t = calculatePrayerTimes(MAKKAH, day(2026, 3, 1));
    const plain = calculateFastingTimes(t);
    expect(plain.imsak).toBeNull();
    expect(plain.fajr).toBe(t.fajr);
    expect(fastingDuration(plain)!.totalMinutes).toBe(Math.floor(minutes(t.fajr, t.maghrib)));
    expect(minutes(calculateFastingTimes(t, 10).imsak, t.fajr)).toBe(10);
  });

  test('the estimate marks are passed on', () => {
    const london = calculatePrayerTimes({ latitude: 51.5074, longitude: -0.1278 }, day(2026, 6, 21));
    expect(calculateFastingTimes(london).estimated).toEqual({ fajr: 'seventh-of-the-night' });
    const polar = calculatePrayerTimes(TROMSO, day(2026, 6, 21));
    expect(calculateFastingTimes(polar).estimated).toEqual({ fajr: 'latitude-45', iftar: 'latitude-45' });
  });
});

describe('month length comes from the calendar', () => {
  test('every month of 1440 to 1455 AH agrees with toGregorian', () => {
    const bad: string[] = [];
    for (let year = 1440; year <= 1455; year++) {
      for (let month = 1; month <= 12; month++) {
        const next = month === 12 ? toGregorian(year + 1, 1, 1) : toGregorian(year, month + 1, 1);
        const length = Math.round((next.getTime() - toGregorian(year, month, 1).getTime()) / 86_400_000);
        if (hijriMonthDays(year, month) !== length) bad.push(`${year}-${month}: ${length}`);
      }
    }
    expect(bad.slice(0, 5)).toEqual([]);
  }, 60000);

  test('the last day of each Ramadan exists', () => {
    for (let year = 1445; year <= 1450; year++) {
      const last = hijriMonthDays(year, 9);
      expect([29, 30]).toContain(last);
      expect(toHijri(toGregorian(year, 9, last)).day).toBe(last);
    }
  });
});

describe('calendar entries', () => {
  const list = (month: number) =>
    getRecommendedFastingDays({ year: 1447, month, day: 1, monthName: '', monthNameArabic: '' });

  test('no optional fast is suggested in Ramadan', () => {
    expect(list(9)).toEqual([]);
  });

  test('no reward promise, no half-of-Sha\'ban rule, no 11 Muharram suggestion', () => {
    expect(list(12).map((d) => d.reason).join()).not.toMatch(/expiat|recommended|virtuous/i);
    expect(list(1).map((d) => d.day)).not.toContain(11);
    const shaban = list(8);
    expect(shaban.map((d) => d.reason).join()).not.toMatch(/first half|Sunnah/i);
    expect(shaban).toContainEqual({ day: null, reason: "The Prophet (peace be upon him) fasted much in Sha'ban" });
    expect(shaban.map((d) => d.day)).toEqual([null, 13, 14, 15]);
  });

  test('event texts promise and recommend nothing', () => {
    const text = JSON.stringify(getAllEvents());
    expect(text).not.toMatch(/recommended|virtuous|blessed|forgiveness|likely|sacred/i);
    expect(text).toContain('odd nights of the last ten');
  });
});

describe('makruh periods', () => {
  test('after Fajr and after Asr are reported', () => {
    const t = calculatePrayerTimes(MAKKAH, day(2026, 1, 15));
    const m = calculateMakruhTimes(t);
    const mid = (a: Date | null, b: Date) => new Date((a!.getTime() + b.getTime()) / 2);
    expect(isMakruhTime(mid(t.fajr, t.sunrise), m)).toBe('afterFajr');
    expect(isMakruhTime(mid(t.asr, new Date(t.sunset.getTime() - 15 * 60000)), m)).toBe('afterAsr');
    expect(isMakruhTime(t.sunrise, m)).toBe('sunrise');
    expect(isMakruhTime(t.sunset, m)).toBe('sunset');
    expect(isMakruhTime(mid(t.sunrise, t.dhuhr), m)).toBeNull();
  });
});

describe('wording', () => {
  const root = join(__dirname, '..');
  const files = [
    'README.md',
    'ROADMAP.md',
    'scripts/check-pack.mjs',
    ...(readdirSync(join(root, 'src'), { recursive: true }) as string[])
      .filter((f) => f.endsWith('.ts'))
      .map((f) => join('src', f)),
  ];
  const found = (pattern: RegExp) => files.filter((f) => pattern.test(readFileSync(join(root, f), 'utf8')));

  test('no comparisons or unmeasured accuracy claims', () => {
    expect(
      found(/most comprehensive|than any other|sub-met|sub-second|arc-second|maximum accuracy|most accurate|most widely|99\.9%|Most (Islamic )?authorities/i),
    ).toEqual([]);
  });

  test('elevation is height above the horizon, with no sea-level example', () => {
    expect(found(/elevation above sea level|elevation: 277/i)).toEqual([]);
    expect(found(/not( height)? above sea level/i)).toEqual(expect.arrayContaining(['README.md', join('src', 'types.ts')]));
  });
});
