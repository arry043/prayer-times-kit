# Changelog

## Unreleased

**Calculated times have changed.**

### Changed
- More than 48 degrees from the equator the default night rule is now one seventh of the night,
  north and south (before: middle of the night everywhere).
- Where a day cannot be worked out above 45 degrees, the whole day is taken from latitude 45 on the
  same longitude. No invalid `Date` is returned there any more.
- The result has a new field, `estimated`, naming each estimated time and the rule used.
- `JAKIM` Fajr angle is 18° (was 20°), per the Mufti of Selangor.
- `toGregorian` throws a `RangeError` for a Hijri day that does not exist.
- `PolarCircleResolution` is now `'latitude-45'`; the earlier values were never used by any option.

### Fixed
- Passing local midnight on the night clocks change no longer moves Isha by hours. Times depend on
  the calendar day only. The same for the day of the year, night portions and upcoming events.
- `toGregorian` returned dates around the year 772. It is now the inverse of `toHijri`.
- Fasting suggestions no longer include 13 Dhul Hijjah.
- `package.json` no longer points at a `dist/index.mjs` that the build never produced.
- Repository links point to `nxbeeeel/deen-prayer`.

### Documentation
- README: 27 method presets with a source or "unverified" for each, limits, and
  install steps from source. Unproven comparisons and accuracy figures removed.

### Added
- Installing from the source now builds the package (`prepare` script).
- CI workflow, contributing guide, issue templates and a security policy.
- `scripts/check-pack.mjs` installs the packed tarball and uses it from ESM, CommonJS and TypeScript.

### Limits
See the README.
