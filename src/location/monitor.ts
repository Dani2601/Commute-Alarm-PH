import { distanceMeters, validPoint, type Fix, type Point } from './distance';

export type Problem =
  | 'notifications'
  | 'denied'
  | 'approximate'
  | 'restricted'
  | 'disabled'
  | 'unavailable';
export type LocationEvent =
  | ({
      status: 'fix';
      speed?: number;
      interval?: number;
      lowBattery?: boolean;
    } & Fix)
  | { status: 'waiting' | 'weak' | 'arrived' | Problem };
export type Reading =
  | { status: 'waiting' | 'weak' | 'stale' | 'arrived' | Problem }
  | {
      status: 'active';
      meters: number;
      accuracy: number;
      lowBattery?: boolean;
      position: Point;
      timestamp?: number;
      speedKmh?: number;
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
  let tracking = false;
  let revision = 0;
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
    revision++;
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
      tracking = event.status === 'weak' || event.status === 'waiting';
      if (tracking) expireAfter(freshnessMs);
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
    tracking = true;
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
      ...(__DEV__ && {
        timestamp: event.timestamp,
        speedKmh:
          event.speed !== undefined &&
          Number.isFinite(event.speed) &&
          event.speed >= 0
            ? Math.round(event.speed * 3.6)
            : undefined,
      }),
      position: { latitude: event.latitude, longitude: event.longitude },
    });
  }
  update({ status: 'waiting' });
  expireAfter(freshnessMs);
  const unsubscribe = watch(receive);
  return {
    refresh() {
      if (expiresAt !== undefined && Date.now() >= expiresAt) expire();
      const checked = revision;
      return () => {
        // A newer native event (including a permission error) takes precedence.
        if (tracking && checked === revision)
          receive({ status: 'unavailable' });
      };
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
