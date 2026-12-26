# Contributing

## Setup

Node 20 or newer.

```bash
npm ci
npm run lint
npm test
npm run build
```

## Adding or changing a calculation method

Prayer times are used for worship, so a value needs proof.

1. Open a "Method proposal" issue first.
2. Give an **official source**: the authority's own page or publication (a ministry, mufti office or
   fatwa council) with the Fajr angle, the Isha angle or interval, any minute offsets, and since when.
   Another app, a library or an aggregator is not an official source.
3. Say which region uses it, and include a few dates from the official timetable to test against.

A value without a source stays marked "unverified" in the README. Please do not send guesses.

## Other changes

- Add a test that fails before your change and passes after it.
- No new runtime dependencies.
- Say in `CHANGELOG.md` when a change alters any calculated time.
- Use [Conventional Commits](https://www.conventionalcommits.org).

## Religious wording

Do not add rulings. Describe what a calculation does and cite the source.
