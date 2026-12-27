# Elevation

[Back to the README](../README.md)

`elevation` is your height in metres **above the surrounding horizon, NOT above sea level**. A town on
a high plateau sees a level horizon: leave it out. A tower or a mountain top that looks down on the
land around it sees the sun earlier and later:

```ts
// An observer about 300 m above the plain below
calculatePrayerTimes({ latitude: 25.2, longitude: 55.27, elevation: 300 }, new Date());
```

It adds `-2.076 × √(elevation) / 60` degrees to the standard solar altitude. Many official timetables
do not do this.
