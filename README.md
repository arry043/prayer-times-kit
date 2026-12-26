# Prayer Times Kit

Islamic prayer times for JavaScript and TypeScript, with Qibla direction, Hijri calendar and fasting
times. No runtime dependencies.

> **Follow your local mosque first.** These are calculated times. A mosque or national authority
> may use other angles, minute offsets, rounding or a printed timetable, and its times come before
> this library's.

**Read [High latitudes](#high-latitudes) and [Limits](#limits) before using this in an app.** Some
times are estimates, and the result says which.

## What it does

- Prayer times from 27 method presets, plus `Custom` for your own angles
- Optional elevation correction for sunrise and sunset
- Hijri date (Umm al-Qura through `Intl`, with an arithmetic fallback) and a list of Islamic dates
- Qibla bearing and distance to the Kaaba
- Compass helpers: magnetic and true heading, field-strength check, tilt compensation
- Makruh, Duha, night portions, fasting times, Friday label, formatting

## Install

The package is **not published on npm yet**. Build it from the source:

```bash
git clone https://github.com/nxbeeeel/prayer-times-kit.git
cd prayer-times-kit
npm ci
npm pack                      # builds, then writes prayer-times-kit-1.0.0.tgz
```

Then, in your project:

```bash
npm install /path/to/prayer-times-kit-1.0.0.tgz
```

## Quick start

```ts
import { calculatePrayerTimes, toHijri, qiblaDirection } from 'prayer-times-kit';

// Only the calendar day of the date counts, not the time of day.
const today = new Date();

const times = calculatePrayerTimes(
  { latitude: 21.4225, longitude: 39.8262 },
  today,
  { method: 'UmmAlQura' },
);

console.log(times.fajr);        // Date, or null if it cannot be worked out here
console.log(times.dhuhr);       // Date
console.log(times.nextPrayer()); // for example 'asr'

const hijri = toHijri(today);
console.log(`${hijri.day} ${hijri.monthName} ${hijri.year}`);

const bearing = qiblaDirection({ latitude: 40.7128, longitude: -74.006 });
console.log(bearing.toFixed(1)); // about 58.5 (New York, from true north)
```

With CommonJS, use `const { calculatePrayerTimes } = require('prayer-times-kit');`.

## Calculation methods

"Source" says where the values can be read. It is not a claim that the authority has confirmed them.

- **adhan-js**: same values as [adhan-js](https://github.com/batoulapps/adhan-js/blob/master/METHODS.md) 4.4.3, minute offsets included.
- **AlAdhan list**: Fajr and Isha match [AlAdhan's method list](https://api.aladhan.com/v1/methods), read 26 December 2026. It is a third party, not the authority.
- **Unverified**: no source found for this preset. Check it with the authority before relying on it.

| Method | Region | Fajr | Isha | Minute offsets in the code | Source |
|---|---|---|---|---|---|
| `MuslimWorldLeague` | Global | 18° | 17° | Dhuhr +1 | adhan-js |
| `Egyptian` | Egypt, Africa | 19.5° | 17.5° | Dhuhr +1 | adhan-js |
| `Karachi` | Pakistan, South Asia | 18° | 18° | Dhuhr +1 | adhan-js |
| `UmmAlQura` | Saudi Arabia | 18.5° | 90 min | none | adhan-js |
| `UmmAlQuraRamadan` | Saudi Arabia, Ramadan | 18.5° | 120 min | none | adhan-js note to add 30 minutes in Ramadan |
| `Dubai` | UAE (Dubai) | 18.2° | 18.2° | Sunrise -3, Dhuhr +3, Asr +3, Maghrib +3 | adhan-js |
| `MoonsightingCommittee` | Global | 18°, seasonal | 18°, seasonal | Dhuhr +5, Maghrib +3 | adhan-js |
| `NorthAmerica` | North America (ISNA) | 15° | 15° | Dhuhr +1 | adhan-js |
| `Kuwait` | Kuwait | 18° | 17.5° | none | adhan-js |
| `Qatar` | Qatar | 18° | 90 min | none | adhan-js |
| `Singapore` | Singapore | 20° | 18° | Dhuhr +1, rounds up | adhan-js |
| `Tehran` | Iran | 17.7° | 14° | Maghrib at 4.5° | adhan-js |
| `Turkey` | Turkey | 18° | 17° | Sunrise -7, Dhuhr +5, Asr +4, Maghrib +7 | adhan-js (it calls this an approximation of Diyanet) |
| `JAKIM` | Malaysia | 18° | 18° | Dhuhr +1 (unverified) | Fajr: Mufti of Selangor, see the note below. Isha: AlAdhan list |
| `Kementerian` | Indonesia | 20° | 18° | Dhuhr +1 (unverified) | AlAdhan list |
| `UOIF` | France | 12° | 12° | none | AlAdhan list |
| `France15` | France | 15° | 15° | none | Unverified |
| `France18` | France | 18° | 18° | none | Unverified |
| `Algeria` | Algeria | 18° | 17° | Dhuhr +1 (unverified) | AlAdhan list |
| `Tunisia` | Tunisia | 18° | 18° | Dhuhr +1 (unverified) | AlAdhan list |
| `Morocco` | Morocco | 19° | 17° | Sunrise -3, Dhuhr +5, Maghrib +5 (unverified) | AlAdhan list |
| `Russia` | Russia | 16° | 15° | none | AlAdhan list |
| `Gulf` | Gulf region | 19.5° | 90 min | none | AlAdhan list |
| `Jordan` | Jordan | 18° | 18° | Dhuhr +1 (unverified) | AlAdhan list, which also adds Maghrib +5; the code does not |
| `Oman` | Oman | 18° | 90 min | none | Unverified |
| `UAE` | UAE | 18.5° | 90 min | none | Unverified |
| `ShiaIthnaAshari` | Shia Ithna-Ashari (Qum) | 16° | 14° | Maghrib at 4° | AlAdhan list |
| `Custom` | Your own | yours | yours | none | n/a |

**Malaysia.** `JAKIM` uses Fajr 18°. The
[Mufti of Selangor](https://www.muftiselangor.gov.my/2025/07/03/15-taudhih-al-falak-fajar-sadiq-dalam-menentukan-permulaan-waktu-solat-subuh/)
writes that the angle changed from 20° to 18° in 2019. The royal approval the page reports is
Selangor's. AlAdhan's list still shows 20°. Other states,
and the official minute adjustments, have not been checked.

## Options

`calculatePrayerTimes(coords, date, options?)`

- `method`: default `'MuslimWorldLeague'`
- `madhab`: `'shafi'` (default) or `'hanafi'`, affects Asr
- `highLatitudeRule`: `'middle-of-the-night'`, `'seventh-of-the-night'` or `'twilight-angle'`. The
  default depends on the latitude, see [High latitudes](#high-latitudes)
- `adjustments`: minutes per prayer, for example `{ fajr: 2 }`
- `rounding`: `'nearest'` (default), `'up'` or `'none'`
- `fajrAngle`, `ishaAngle`, `ishaInterval`: only with `'Custom'`

## High latitudes

Far from the equator, twilight may never end in summer, and inside the polar circles the sun may not
rise or set. These are calculation conventions, not a ruling. Ask your local mosque what it follows.

- **Night rule.** More than 48 degrees from the equator, north or south, the default is
  `'seventh-of-the-night'`; otherwise `'middle-of-the-night'`.
- **Latitude 45.** Only when the sun does not rise or does not set at the place, the **whole day** is
  that of latitude 45 on the same longitude and hemisphere. This is a choice of this library and of the
  deen.in app, not yet reviewed by a scholar. It is not a council ruling.
  [Dar al-Ifta al-Misriyyah](https://www.dar-alifta.org/ar/fatwa/details/13433/) quotes, for 48 to 66
  degrees, working out Isha and Fajr by proportion from latitude 45, which is not what this library does.
- **Real times are never replaced.** When the sun rises and sets, its sunrise, Dhuhr and sunset are
  kept, and Asr when there is one.
- **`fajr`, `asr` and `isha` can be `null`.** When a time cannot be worked out, or comes out of order
  (Fajr not before sunrise, Asr not between Dhuhr and Maghrib, Isha not after Maghrib), it is `null`.
  When Isha would be at or after the next Fajr, that Isha is `null` and the Fajr stays. This happens
  with a fixed Isha interval, such as `UmmAlQura`, in very short summer nights. Show it as not worked
  out, and ask your local mosque.
- **Check `estimated`.** It names each time that is an estimate, and the rule used. It is empty when
  no time is an estimate. Show it to your users.

```ts
const tromso = calculatePrayerTimes({ latitude: 69.6492, longitude: 18.9553 }, new Date(2026, 5, 21));
console.log(tromso.estimated.fajr); // 'latitude-45'
```

## Limits

- **Time zones.** The library has no time-zone data. It reads the calendar day from the device's own
  clock and returns instants. For a place far from the device's zone, check that the day is the one you meant.
- **Night portions** from `calculateSunnahTimes` run from sunset to the next **Fajr**. They are `null`
  when that Fajr is. adhan-js starts from Maghrib, which is later than sunset for some methods.
- **`nextPrayer()`** never returns sunrise and skips a `null` time. After the day's last prayer it
  returns `'none'`: ask for the next day.
- **`currentPrayer()`** looks at one day only. Between midnight and that day's Fajr it returns
  `'none'`, although the previous day's Isha or Maghrib may still be running. It can return
  `'sunrise'`, which is not a prayer, and it passes over a `null` time to the one before it.
- **`UmmAlQura` does not switch to 120 minutes in Ramadan by itself.** Choose `UmmAlQuraRamadan` for
  those nights.
- **Islamic dates begin the evening before.** The night of 27 Ramadan starts at Maghrib on the
  Gregorian day before the one listed. This holds for Laylat al-Qadr and every other date.
- **Hijri dates** are calculated (Umm al-Qura). A month that starts by moon sighting can differ by a
  day. There is no built-in adjustment setting.
- **Fasting suggestions** leave out 1 Shawwal and 10 to 13 Dhul Hijjah, going by the Hijri date you
  pass in. If the calculated date is a day off from your local one, so is that. There are no Monday or
  Thursday suggestions. Check the day against your local calendar. The library does not cover the case
  of a pilgrim who has no sacrifice to offer and the days of Tashreeq: ask a scholar.
- **Dates in the event list are calendar labels**, not a recommendation. Whether to mark the Mawlid,
  27 Rajab and mid-Sha'ban is disputed among scholars.
- **Not yet reviewed by a scholar:** the latitude 45 rule, an Isha that would pass the next Fajr, and
  the margins used for the makruh periods and Duha.
- **`MoonsightingCommittee`** applies its one-seventh step from 55 degrees north only, as adhan-js
  does. South of the equator it does not.
- **Imsak** is an optional caution margin, off unless you pass an offset. The fast is counted from
  Fajr: [eating is allowed until Fajr](https://hadeethenc.com/en/browse/hadith/3015).
- **Makruh periods** after Fajr and after Asr are counted from the calculated time, not from when
  you pray.
- **Event list, Makruh and Duha minute margins** are common conventions with no authority cited here.
- No accuracy figure is claimed against official timetables. None has been measured.

## Qibla compass

The Qibla bearing is from **true north**, but a phone's magnetometer reads **magnetic north**. Add the
local declination (from the World Magnetic Model) before drawing an arrow:

```ts
const heading = magneticToTrue(tiltCompensatedHeading(accel, mag), declination);
const turn = angleDelta(heading, qiblaDirection(coords)); // signed, shortest way
```

Use `classifyFieldMagnitude(magneticFieldMagnitude(mag))` to warn about nearby metal.

## Elevation

`elevation` is your height in metres **above the surrounding horizon, NOT above sea level**. A town on
a high plateau sees a level horizon: leave it out. A tower or a mountain top that looks down on the
land around it sees the sun earlier and later:

```ts
// An observer about 300 m above the plain below
calculatePrayerTimes({ latitude: 25.2, longitude: 55.27, elevation: 300 }, new Date());
```

It adds `-2.076 × √(elevation) / 60` degrees to the standard solar altitude. Many official timetables
do not do this.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md). A new method, or a change to one, needs an official source.
Report security problems privately: [SECURITY.md](SECURITY.md).

## Licence

MIT. Made for [deen.in](https://deenin.app).

The sun calculations are based on [adhan-js](https://github.com/batoulapps/adhan-js) by Batoul Apps
(MIT). Its notice is in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
