import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

// Test points north of the sample Ayala MRT Station destination.
const latitude = new Map([
  ['far', '14.56094'],
  ['near', '14.55224'],
  ['closer', '14.54984'],
]);
const longitude = '121.02767';
const [platform, device, point] = process.argv.slice(2);
const lat = latitude.get(point);
const android = platform === 'android' && /^emulator-\d+$/.test(device);
const ios =
  platform === 'ios' &&
  /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(device);
if (!lat || !(android || ios)) {
  throw new Error(
    'Usage: node scripts/simulate-gps.mjs android|ios emulator-PORT|UDID far|near|closer',
  );
}
if (android) {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  const adb = sdk ? join(sdk, 'platform-tools', 'adb') : 'adb';
  execFileSync(adb, ['-s', device, 'emu', 'geo', 'fix', longitude, lat], {
    stdio: 'inherit',
  });
} else {
  execFileSync(
    'xcrun',
    ['simctl', 'location', device, 'set', lat + ',' + longitude],
    { stdio: 'inherit' },
  );
}
