import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

// Synthetic trips due north of the sample Ayala MRT Station destination.
// Only virtual devices are accepted. Nothing here ships in the app.
const points = new Map([
  ['far', 14.56094],
  ['near', 14.55224],
  ['closer', 14.54984],
]);
const speeds = new Map([
  ['walk', 1.5],
  ['bus', 10],
  ['mrt', 25],
]);
const longitude = '121.02767';
const [platform, device, scenario] = process.argv.slice(2);
const android = platform === 'android' && /^emulator-\d+$/.test(device);
const ios =
  platform === 'ios' &&
  /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(device);
if (!(android || ios) || !(points.has(scenario) || speeds.has(scenario))) {
  throw new Error(
    'Usage: node scripts/simulate-gps.mjs android|ios emulator-PORT|UDID far|near|closer|walk|bus|mrt',
  );
}
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
const adb = sdk ? join(sdk, 'platform-tools', 'adb') : 'adb';
function send(latitude, speed = 0) {
  if (android) {
    execFileSync(
      adb,
      // The Android emulator accepts velocity in knots.
      [
        '-s',
        device,
        'emu',
        'geo',
        'fix',
        longitude,
        String(latitude),
        '10',
        '9',
        ((speed * 3600) / 1852).toFixed(3),
      ],
      {
        stdio: 'inherit',
      },
    );
  } else {
    execFileSync(
      'xcrun',
      ['simctl', 'location', device, 'set', latitude + ',' + longitude],
      {
        stdio: 'inherit',
      },
    );
  }
}
if (points.has(scenario)) {
  send(points.get(scenario));
} else {
  // Cross the 500 m boundary after 15 seconds. Hold the final point for
  // another update so slower device sampling can observe it.
  const speed = speeds.get(scenario);
  const started = Date.now();
  for (let second = 0; second <= 30; second++) {
    await wait(Math.max(0, started + second * 1000 - Date.now()));
    const remaining = 500 + (15 - second) * speed;
    send((14.54894 + remaining / 111195).toFixed(7), speed);
  }
  await wait(3000);
  send((14.54894 + (500 - 15 * speed) / 111195).toFixed(7));
}
