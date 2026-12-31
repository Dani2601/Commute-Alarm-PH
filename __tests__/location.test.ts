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
  const tracker = monitor(
    destination,
    100,
    receive => {
      send = receive;
      return stop;
    },
    update,
  );
  return { ...tracker, send, stop, update };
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
  expect(update).toHaveBeenLastCalledWith({ status: 'arrived' });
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

test('a long sampling interval never makes an old arrival fix eligible', () => {
  const { send, refresh, update, close } = watch();
  send({ ...fix, latitude: 1, interval: 120000 });
  jest.setSystemTime(fix.timestamp + 60000);
  send({ ...fix, timestamp: Date.now() - freshnessMs, interval: 120000 });
  refresh();
  expect(update).toHaveBeenLastCalledWith(
    expect.objectContaining({ status: 'active' }),
  );
  jest.setSystemTime(fix.timestamp + 120000 + freshnessMs);
  refresh();
  expect(update).toHaveBeenLastCalledWith({ status: 'stale' });
  close();
});

test('recovered arrival wins once over late fixes and suspended timers', () => {
  const { send, refresh, confirmArrival, update, close } = watch();
  confirmArrival();
  confirmArrival();
  send({ ...fix, latitude: 1 });
  jest.advanceTimersByTime(freshnessMs);
  refresh();
  expect(update).toHaveBeenCalledTimes(2);
  expect(update).toHaveBeenLastCalledWith({ status: 'arrived' });
  close();
});

test('recovery after pause cannot revive a closed watch', () => {
  const { close, confirmArrival, update } = watch();
  close();
  confirmArrival();
  expect(update).toHaveBeenCalledTimes(1);
});

test('a suspect native jump hides distance until a confirmed fix arrives', () => {
  const { send, update, close } = watch();
  send({ ...fix, latitude: 1 });
  send({ status: 'weak' });
  expect(update).toHaveBeenLastCalledWith({ status: 'weak' });
  jest.advanceTimersByTime(freshnessMs);
  expect(update).toHaveBeenLastCalledWith({ status: 'stale' });
  send({ status: 'arrived' });
  send({ status: 'weak' });
  expect(update).toHaveBeenLastCalledWith({ status: 'arrived' });
  close();
});

test('an older recovery response cannot override newer fixes or permission errors', () => {
  const { refresh, send, update, close } = watch();
  send({ status: 'waiting' });
  const first = refresh();
  send({ ...fix, latitude: 1 });
  first();
  expect(update).toHaveBeenLastCalledWith(
    expect.objectContaining({ status: 'active' }),
  );
  const second = refresh();
  send({ status: 'notifications' });
  second();
  refresh()();
  expect(update).toHaveBeenLastCalledWith({ status: 'notifications' });
  close();
});

test.each([
  ['walking', 1.5],
  ['bus', 10],
  ['MRT', 25],
] as const)(
  'a %s approach arrives once after clearing GPS uncertainty',
  (_, speed) => {
    const { send, update, close } = watch();
    for (let second = 0; second <= 30; second++) {
      const meters = 100 + (15 - second) * speed;
      jest.advanceTimersByTime(1000);
      send({
        ...fix,
        latitude: meters / 111195,
        accuracy: 5,
        timestamp: Date.now(),
      });
      if (second <= 15)
        expect(update).toHaveBeenLastCalledWith(
          expect.objectContaining({ status: 'active' }),
        );
    }
    expect(
      update.mock.calls.filter(([reading]) => reading.status === 'arrived'),
    ).toHaveLength(1);
    close();
  },
);
