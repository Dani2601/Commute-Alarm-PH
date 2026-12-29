import { distanceMeters, validPoint, type Fix, type Point } from './distance';

export type Problem =
  | 'notifications'
  | 'denied'
  | 'approximate'
  | 'restricted'
  | 'disabled'
  | 'unavailable';
export type LocationEvent =
  | ({ status: 'fix'; interval?: number; lowBattery?: boolean } & Fix)
  | { status: 'waiting' | 'arrived' | Problem };
export type Reading =
  | { status: 'waiting' | 'weak' | 'stale' | Problem }
  | {
      status: 'active' | 'arrived';
      meters: number;
      accuracy: number;
      lowBattery?: boolean;
      position?: Point;
    };
export type Watch = (receive: (event: LocationEvent) => void) => () => void;
export const freshnessMs = 15000;

// Require the full reported accuracy circle to fit inside the selected radius.
export function monitor(
  destination: Point,
  radius: number,
  watch: Watch,
  update: (reading: Reading) => void,
) {
  let stopped = false;
  let lastTimestamp = -Infinity;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  function expireAfter(ms: number) {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      if (!stopped) update({ status: 'stale' });
    }, ms);
  }
  function receive(event: LocationEvent) {
    if (stopped) return;
    if (event.status === 'arrived') {
      stopped = true;
      clearTimeout(timeout);
      update({ status: 'arrived', meters: 0, accuracy: 0 });
      return;
    }
    if (event.status !== 'fix') {
      clearTimeout(timeout);
      update({ status: event.status });
      if (event.status === 'waiting') expireAfter(freshnessMs);
      return;
    }
    const age = Date.now() - event.timestamp;
    if (
      !Number.isFinite(age) ||
      age < -1000 ||
      age >= freshnessMs ||
      event.timestamp <= lastTimestamp
    )
      return;
    lastTimestamp = event.timestamp;
    expireAfter(freshnessMs + (event.interval ?? 0) - Math.max(age, 0));
    const accuracy = event.accuracy;
    if (
      !validPoint(event) ||
      !Number.isFinite(accuracy) ||
      accuracy <= 0 ||
      accuracy > Math.min(100, radius / 2)
    ) {
      update({ status: 'weak' });
      return;
    }
    if (!validPoint(destination) || !Number.isFinite(radius) || radius <= 0) {
      update({ status: 'unavailable' });
      return;
    }
    const meters = distanceMeters(event, destination);
    const arrived = meters + accuracy <= radius;
    if (arrived) {
      stopped = true;
      clearTimeout(timeout);
    }
    update({
      status: arrived ? 'arrived' : 'active',
      meters,
      accuracy,
      lowBattery: event.lowBattery,
      ...(arrived
        ? {}
        : {
            position: { latitude: event.latitude, longitude: event.longitude },
          }),
    });
  }
  receive({ status: 'waiting' });
  const unsubscribe = watch(receive);
  return () => {
    stopped = true;
    clearTimeout(timeout);
    unsubscribe();
  };
}
