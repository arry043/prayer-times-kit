// Packs the library, installs the tarball into an empty temporary folder, and uses it the way
// the README does, from ESM, from CommonJS and from TypeScript.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(import.meta.url), '../..');
const work = mkdtempSync(join(tmpdir(), 'prayer-times-kit-pack-'));
const run = (cmd, args, cwd = work) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const body = `
const times = calculatePrayerTimes(
  { latitude: 21.4225, longitude: 39.8262 },
  new Date(2026, 0, 15, 12),
  { method: 'UmmAlQura' },
);
if (!times.fajr || !(times.fajr < times.dhuhr)) throw new Error('bad prayer times');
const hijri = toHijri(new Date(2026, 0, 15, 12));
if (!hijri.monthName) throw new Error('no Hijri month');
const bearing = qiblaDirection({ latitude: 40.7128, longitude: -74.006 });
if (Math.abs(bearing - 58.5) > 1) throw new Error('bad qibla ' + bearing);
`;
const names = '{ calculatePrayerTimes, toHijri, qiblaDirection }';

try {
  run('npm', ['pack', '--pack-destination', work], root);
  const tarball = readdirSync(work).find((f) => f.endsWith('.tgz'));
  writeFileSync(join(work, 'package.json'), JSON.stringify({ name: 'consumer', version: '0.0.0', private: true }));
  run('npm', ['install', '--no-audit', '--no-fund', join(work, tarball)]);

  writeFileSync(join(work, 'esm.mjs'), `import ${names} from 'prayer-times-kit';\n${body}`);
  run(process.execPath, ['esm.mjs']);
  console.log('ESM import: ok');

  writeFileSync(join(work, 'cjs.cjs'), `const ${names} = require('prayer-times-kit');\n${body}`);
  run(process.execPath, ['cjs.cjs']);
  console.log('CommonJS require: ok');

  // Both loaders must offer the same names.
  writeFileSync(
    join(work, 'same.mjs'),
    `import { createRequire } from 'node:module';
import * as esm from 'prayer-times-kit';
const cjs = createRequire(import.meta.url)('prayer-times-kit');
// Node adds these when ESM imports a CommonJS package ('module.exports' since Node 23); none is an export of ours.
const names = Object.keys(esm).filter((k) => !['default', '__esModule', 'module.exports'].includes(k));
const a = names.sort().join();
const b = Object.keys(cjs).filter((k) => k !== '__esModule').sort().join();
if (a !== b) throw new Error('ESM and CommonJS exports differ:\\n' + a + '\\n' + b);
console.log(names.length);
`,
  );
  console.log(`Same export names: ok (${run(process.execPath, ['same.mjs']).trim()})`);

  const types = `import ${names} from 'prayer-times-kit';\nimport type { PrayerTimesResult } from 'prayer-times-kit';\n${body}const typed: PrayerTimesResult = times;\nexport { typed };\n`;
  writeFileSync(join(work, 'types-esm.mts'), types);
  writeFileSync(join(work, 'types-cjs.cts'), types);
  const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
  run(process.execPath, [tsc, '--noEmit', '--strict', '--module', 'nodenext', '--target', 'es2022', 'types-esm.mts', 'types-cjs.cts']);
  console.log('Types (ESM and CommonJS): ok');
} catch (error) {
  console.error(error.stderr || error.stdout || error.message);
  process.exitCode = 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
