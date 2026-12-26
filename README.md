# deen-prayer

Islamic prayer times, Qibla direction and Hijri date helpers in TypeScript. No runtime dependencies.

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
- Makruh, Duha, night portions, Imsak and Iftar, Friday label, formatting

## Install

The package is **not published on npm yet**. Build it from the source:

```bash
git clone https://github.com/nxbeeeel/deen-prayer.git
cd deen-prayer
npm ci
npm pack                      # builds, then writes deen-prayer-1.0.0.tgz
```

Then, in your project:

```bash
npm install /path/to/deen-prayer-1.0.0.tgz
```

## Quick start

```ts
import { calculatePrayerTimes, toHijri, qiblaDirection } from 'deen-prayer';

// Only the calendar day of the date counts, not the time of day.
const today = new Date();

const times = calculatePrayerTimes(
  { latitude: 21.4225, longitude: 39.8262, elevation: 277 },
  today,
  { method: 'UmmAlQura' },
);

console.log(times.fajr);        // Date
console.log(times.dhuhr);       // Date
console.log(times.nextPrayer()); // for example 'asr'

const hijri = toHijri(today);
console.log(`${hijri.day} ${hijri.monthName} ${hijri.year}`);

const bearing = qiblaDirection({ latitude: 40.7128, longitude: -74.006 });
console.log(bearing.toFixed(1)); // about 58.5 (New York, from true north)
```

With CommonJS, use `const { calculatePrayerTimes } = require('deen-prayer');`.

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
writes that the angle changed from 20° to 18° in 2019. AlAdhan's list still shows 20°. Other states,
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
- **Latitude 45.** More than 45 degrees from the equator, when the day cannot be worked out at the
  place (no sunrise or sunset, a missing time, or times out of order), the **whole day** is that of
  latitude 45 on the same longitude and hemisphere. The reference latitude is attributed to the Muslim
  World League Fiqh Council; this project has not checked that decision's text.
- **This can replace a real sunrise and sunset.** Next to the polar night the sun may rise for a short
  while but give no Asr. The whole day is then taken from latitude 45 (Tromsø in 2026: 20 such days
  with `MuslimWorldLeague`), and its times can be hours away from the sunrise and sunset you can see.
  Expect a jump between such a day and its neighbours.
- **Check `estimated`.** It names each time that is an estimate, and the rule used. It is empty when
  every time comes from the sun at that place. Show it to your users.

```ts
const tromso = calculatePrayerTimes({ latitude: 69.6492, longitude: 18.9553 }, new Date(2026, 5, 21));
console.log(tromso.estimated.fajr); // 'latitude-45'
```

## Limits

- **Time zones.** The library has no time-zone data. It reads the calendar day from the device's own
  clock and returns instants. For a place far from the device's zone, check that the day is the one you meant.
- **Night portions** from `calculateSunnahTimes` run from sunset to the next **sunrise**. adhan-js
  counts to the next Fajr.
- **Hijri dates** are calculated. A month that starts by moon sighting can differ by a day. There is
  no built-in adjustment setting.
- **Fasting suggestions** leave out 1 Shawwal and 10 to 13 Dhul Hijjah, going by the Hijri date you
  pass in. If the calculated date is a day off from your local one, so is that. There are no Monday or
  Thursday suggestions. Check the day against your local calendar.
- **`MoonsightingCommittee`** applies its one-seventh step from 55 degrees north only, as adhan-js
  does. South of the equator it does not.
- **Event list, Imsak (10 minutes before Fajr), Makruh and Duha minute margins** are common
  conventions with no authority cited here.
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

Pass `elevation` in metres to move sunrise earlier and sunset later:
`-2.076 × √(elevation) / 60` degrees added to the standard solar altitude. Many official timetables
do not do this.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md). A new method, or a change to one, needs an official source.
Report security problems privately: [SECURITY.md](SECURITY.md).

## Licence

MIT. Made for [deen.in](https://deenin.app).
