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
  | { status: 'waiting' | 'weak' | 'stale' | 'arrived' | Problem }
  | {
      status: 'active';
      meters: number;
      accuracy: number;
      lowBattery?: boolean;
      position: Point;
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
  let expiresAt: number | undefined;
  function expire() {
    if (stopped || expiresAt === undefined) return;
    clearTimeout(timeout);
    expiresAt = undefined;
    update({ status: 'stale' });
  }
  function expireAfter(ms: number) {
    clearTimeout(timeout);
    expiresAt = Date.now() + ms;
    timeout = setTimeout(expire, ms);
  }
  function receive(event: LocationEvent) {
    if (stopped) return;
    if (event.status === 'arrived') {
      stopped = true;
      clearTimeout(timeout);
      update({ status: 'arrived' });
      return;
    }
    if (event.status !== 'fix') {
      clearTimeout(timeout);
      expiresAt = undefined;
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
    // A longer sampling target affects the display only, never arrival eligibility.
    const interval = event.interval ?? 0;
    const grace =
      Number.isFinite(interval) && interval >= 0 && interval <= 120000
        ? interval
        : 0;
    expireAfter(freshnessMs + grace - Math.max(age, 0));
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
    if (meters + accuracy <= radius) {
      receive({ status: 'arrived' });
      return;
    }
    update({
      status: 'active',
      meters,
      accuracy,
      lowBattery: event.lowBattery,
      position: { latitude: event.latitude, longitude: event.longitude },
    });
  }
  receive({ status: 'waiting' });
  const unsubscribe = watch(receive);
  return {
    refresh() {
      if (expiresAt !== undefined && Date.now() >= expiresAt) expire();
    },
    confirmArrival() {
      receive({ status: 'arrived' });
    },
    close() {
      stopped = true;
      clearTimeout(timeout);
      unsubscribe();
    },
  };
}
