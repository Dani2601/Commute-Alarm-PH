import { NativeModules } from 'react-native';

import { validPoint, type Fix, type Point } from './distance';
import { freshnessMs } from './monitor';
import { inside, coordinate, philippines } from '../maps/geometry';

export type Lookup = Point | 'denied' | 'unavailable' | 'outside';

// Only invoked by the picker button. Never start the live trip service.
export async function mapPosition(signal: AbortSignal): Promise<Lookup> {
  const bridge = NativeModules.ParaPoLocation;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => bridge?.cancelLookup?.();
  try {
    // Keep optional map modules out of app startup.
    const { requestMapPermission } =
      require('./mapPermission') as typeof import('./mapPermission');
    if (!(await requestMapPermission())) return 'denied';
    if (signal.aborted) return 'unavailable';
    signal.addEventListener('abort', cancel);
    const fix = await Promise.race<Fix | null>([
      bridge.locateOnce(),
      new Promise<null>(resolve => {
        timeout = setTimeout(() => resolve(null), 15000);
      }),
    ]);
    if (
      !fix ||
      !validPoint(fix) ||
      !(fix.accuracy > 0 && fix.accuracy <= 100) ||
      !Number.isFinite(fix.timestamp) ||
      Date.now() - fix.timestamp > freshnessMs ||
      fix.timestamp > Date.now() + 1000
    )
      return 'unavailable';
    if (!inside(coordinate(fix), philippines)) return 'outside';
    return { latitude: fix.latitude, longitude: fix.longitude };
  } catch {
    return 'unavailable';
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', cancel);
    if (!signal.aborted && timeout !== undefined) cancel();
  }
}
