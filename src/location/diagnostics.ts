import { Platform, Share } from 'react-native';
import type { Reading } from './monitor';
import { readDevice } from './device';

// One live leg only. No coordinates, destination, or history of GPS samples.
export type Metrics = {
  started: number;
  arrived?: number;
  batteryStart?: number;
  fixes: number;
  weak: number;
  stale: number;
  lastFix?: number;
  gap?: number;
  longestGap?: number;
};

export async function deviceSample() {
  const device = await readDevice().catch(() => undefined);
  const level = device?.battery;
  return {
    running: device?.running,
    battery:
      level !== undefined && level >= 0 && level <= 100 ? level : undefined,
  };
}

export function begin(): Metrics {
  return { started: Date.now(), fixes: 0, weak: 0, stale: 0 };
}

export function record(metrics: Metrics, reading: Reading) {
  if (metrics.arrived !== undefined) return;
  if (reading.status === 'arrived') {
    metrics.arrived = Date.now();
  } else if (reading.status === 'active') {
    metrics.fixes++;
    if (metrics.lastFix !== undefined && reading.timestamp !== undefined) {
      metrics.gap = (reading.timestamp - metrics.lastFix) / 1000;
      metrics.longestGap = Math.max(metrics.longestGap ?? 0, metrics.gap);
    }
    metrics.lastFix = reading.timestamp;
  } else if (reading.status === 'waiting') {
    // Exclude paused time from the interval between consecutive fixes.
    metrics.lastFix = undefined;
    metrics.gap = undefined;
  } else if (reading.status === 'weak') metrics.weak++;
  else if (reading.status === 'stale') metrics.stale++;
}

export function elapsed(metrics: Metrics) {
  return Math.max(
    0,
    Math.floor(((metrics.arrived ?? Date.now()) - metrics.started) / 1000),
  );
}

// Allowlist all fields. Never serialize a reading, route or native event.
export function report(
  metrics: Metrics | undefined,
  radius: number,
  arrived: boolean,
  device: Awaited<ReturnType<typeof deviceSample>>,
  reading?: Reading,
) {
  const fix = reading?.status === 'active' ? reading : undefined;
  return JSON.stringify(
    {
      report: 'ParaPo trip diagnostics v1',
      platform: Platform.OS,
      osVersion: Platform.Version,
      radiusM: radius,
      elapsedSeconds: metrics && elapsed(metrics),
      monitorRunning: device.running,
      arrivals: arrived ? 1 : 0,
      gpsUpdates: metrics?.fixes,
      weakReadings: metrics?.weak,
      staleEvents: metrics?.stale,
      lastGapSeconds: metrics?.gap,
      longestGapSeconds: metrics?.longestGap,
      accuracyM: fix && Math.ceil(fix.accuracy),
      remainingM: fix && Math.round(fix.meters),
      speedKmh: fix?.speedKmh,
      batteryStartPercent: metrics?.batteryStart,
      batteryNowPercent: device.battery,
      deviceBatteryDropPoints:
        metrics?.batteryStart !== undefined && device.battery !== undefined
          ? metrics.batteryStart - device.battery
          : undefined,
    },
    null,
    2,
  );
}

export function shareReport(message: string) {
  return Share.share({ message });
}
