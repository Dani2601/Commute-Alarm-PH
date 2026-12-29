import { distanceMeters, formatDistance } from '../src/location/distance';
import {
  monitor,
  freshnessMs,
  type LocationEvent,
} from '../src/location/monitor';

const destination = { latitude: 0, longitude: 0 };
const fix = {
  ...destination,
  status: 'fix' as const,
  accuracy: 10,
  timestamp: 100000,
};
function watch() {
  let send!: (event: LocationEvent) => void;
  const stop = jest.fn();
  const update = jest.fn();
  const close = monitor(
    destination,
    100,
    receive => {
      send = receive;
      return stop;
    },
    update,
  );
  return { close, send, stop, update };
}

beforeEach(() => {
  jest.useFakeTimers({ now: fix.timestamp });
});
afterEach(() => {
  jest.useRealTimers();
});

test('Haversine handles coincident points and the date line', () => {
  expect(distanceMeters(destination, destination)).toBe(0);
  expect(
    distanceMeters(
      { ...destination, longitude: 179.5 },
      { ...destination, longitude: -179.5 },
    ),
  ).toBeCloseTo(111195, 0);
  expect(() =>
    distanceMeters(destination, { ...destination, latitude: 91 }),
  ).toThrow(RangeError);
  expect(formatDistance(1334)).toBe('1.3 km');
  expect(formatDistance(367)).toBe('367 m');
});

test('only a fresh, accurate fix fully inside the radius triggers arrival once', () => {
  const { send, update, close, stop } = watch();
  send({ ...fix, timestamp: fix.timestamp - freshnessMs });
  send({ ...fix, timestamp: fix.timestamp + 2000 });
  expect(update).toHaveBeenCalledTimes(1);
  send({ ...fix, latitude: 0.00085 });
  expect(update).toHaveBeenLastCalledWith(
    expect.objectContaining({ status: 'active' }),
  );
  send({ ...fix, timestamp: fix.timestamp - 1 });
  expect(update).toHaveBeenCalledTimes(2);
  send({ ...fix, timestamp: fix.timestamp + 1 });
  send({ ...fix, timestamp: fix.timestamp + 2 });
  jest.advanceTimersByTime(freshnessMs);
  expect(update).toHaveBeenCalledTimes(3);
  expect(update).toHaveBeenLastCalledWith({
    status: 'arrived',
    meters: 0,
    accuracy: 10,
  });
  close();
  expect(stop).toHaveBeenCalledTimes(1);
});

test.each([
  { accuracy: 51 },
  { accuracy: 0 },
  { accuracy: NaN },
  { longitude: 181 },
])('rejects weak or invalid readings %j', bad => {
  const { send, update, close } = watch();
  send({ ...fix, ...bad });
  expect(update).toHaveBeenLastCalledWith({ status: 'weak' });
  close();
});

test('expires by fix time, recovers and ignores updates after teardown', () => {
  const { send, update, close } = watch();
  send({ ...fix, latitude: 1, timestamp: fix.timestamp - 5000 });
  jest.advanceTimersByTime(freshnessMs - 5000);
  expect(update).toHaveBeenLastCalledWith({ status: 'stale' });
  send({ ...fix, latitude: 1, timestamp: Date.now() });
  close();
  send({ ...fix, timestamp: Date.now() + 1 });
  jest.advanceTimersByTime(freshnessMs);
  expect(update).toHaveBeenLastCalledWith(
    expect.objectContaining({ status: 'active' }),
  );
});
