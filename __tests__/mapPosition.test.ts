import { NativeModules } from 'react-native';
import { mapPosition } from '../src/location/mapPosition';

const mockPermission = jest.fn();
jest.mock('@maplibre/maplibre-react-native', () => ({
  LocationManager: { requestPermissions: () => mockPermission() },
}));

const locateOnce = jest.fn();
const cancelLookup = jest.fn();
beforeEach(() => {
  jest.clearAllMocks();
  NativeModules.ParaPoLocation = { locateOnce, cancelLookup };
  mockPermission.mockResolvedValue(true);
});
const point = { latitude: 10.315, longitude: 123.89 };

test('permission denial and early cancellation skip GPS', async () => {
  const request = new AbortController();
  mockPermission.mockResolvedValueOnce(false);
  expect(await mapPosition(request.signal)).toBe('denied');
  const result = mapPosition(request.signal);
  request.abort();
  expect(await result).toBe('unavailable');
  expect(locateOnce).not.toHaveBeenCalled();
});

test('only a fresh, accurate Philippine fix can move the camera', async () => {
  const signal = new AbortController().signal;
  const fix = { ...point, accuracy: 10, timestamp: Date.now() };
  locateOnce
    .mockResolvedValueOnce({ ...fix, timestamp: 0 })
    .mockResolvedValueOnce({ ...fix, accuracy: 500 })
    .mockResolvedValueOnce({ ...fix, longitude: 1 })
    .mockResolvedValueOnce(fix);
  expect(await mapPosition(signal)).toBe('unavailable');
  expect(await mapPosition(signal)).toBe('unavailable');
  expect(await mapPosition(signal)).toBe('outside');
  expect(await mapPosition(signal)).toEqual(point);
  expect(cancelLookup).toHaveBeenCalledTimes(4);
});

test('a GPS timeout releases the pending native request', async () => {
  jest.useFakeTimers();
  try {
    locateOnce.mockReturnValueOnce(new Promise(() => {}));
    const result = mapPosition(new AbortController().signal);
    await jest.advanceTimersByTimeAsync(15000);
    expect(await result).toBe('unavailable');
    expect(cancelLookup).toHaveBeenCalledTimes(1);
  } finally {
    jest.useRealTimers();
  }
});
