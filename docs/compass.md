# Qibla compass

[Back to the README](../README.md)

The Qibla bearing is from **true north**, but a phone's magnetometer reads **magnetic north**. Add the
local declination (from the World Magnetic Model) before drawing an arrow:

```ts
const heading = magneticToTrue(tiltCompensatedHeading(accel, mag), declination);
const turn = angleDelta(heading, qiblaDirection(coords)); // signed, shortest way
```

Use `classifyFieldMagnitude(magneticFieldMagnitude(mag))` to warn about nearby metal.
