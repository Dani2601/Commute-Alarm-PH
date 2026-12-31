import { begin, elapsed, record, report } from '../src/location/diagnostics';

afterEach(() => {
  jest.useRealTimers();
});

test('pauses break GPS intervals and arrival freezes the elapsed time', () => {
  jest.useFakeTimers({ now: 100000 });
  const metrics = begin();
  const fix = {
    status: 'active' as const,
    accuracy: 5,
    meters: 800,
    position: { latitude: 14.56094, longitude: 121.02767 },
  };
  record(metrics, { ...fix, timestamp: 100000 });
  record(metrics, { ...fix, timestamp: 105000 });
  record(metrics, { status: 'waiting' });
  record(metrics, { ...fix, timestamp: 135000 });
  expect(metrics.gap).toBeUndefined();
  expect(metrics.longestGap).toBe(5);
  record(metrics, { status: 'stale' });
  jest.advanceTimersByTime(40000);
  record(metrics, { status: 'arrived' });
  jest.advanceTimersByTime(60000);
  record(metrics, { status: 'arrived' });
  expect(elapsed(metrics)).toBe(40);
  expect(metrics.stale).toBe(1);
  expect(JSON.stringify(metrics)).not.toMatch(/14\.56094|121\.02767/);
});

test('a recovered arrival omits missing battery, timing and GPS history', () => {
  const result = JSON.parse(
    report(undefined, 250, true, { running: false, battery: undefined }),
  );
  expect(result).toMatchObject({ arrivals: 1, radiusM: 250 });
  expect(result).not.toHaveProperty('elapsedSeconds');
  expect(result).not.toHaveProperty('gpsUpdates');
  expect(result).not.toHaveProperty('deviceBatteryDropPoints');
});
