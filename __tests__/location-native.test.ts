import {
  Linking,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import {
  recoverTrip,
  locationWatch,
  openLocationSettings,
} from '../src/location/native';

const mockRemove = jest.fn();
let mockReceive: (event: unknown) => void;
jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  NativeModules: {
    ParaPoLocation: {
      start: jest.fn(),
      stop: jest.fn(),
      recovery: jest.fn(),
      clear: jest.fn(),
    },
  },
  NativeEventEmitter: class {
    addListener(_name: string, callback: typeof mockReceive) {
      mockReceive = callback;
      return { remove: mockRemove };
    }
  },
  PermissionsAndroid: {
    PERMISSIONS: {
      ACCESS_FINE_LOCATION: 'fine',
      ACCESS_COARSE_LOCATION: 'coarse',
    },
    check: jest.fn(),
    requestMultiple: jest.fn(),
  },
  Linking: { sendIntent: jest.fn(), openSettings: jest.fn() },
}));

const bridge = NativeModules.ParaPoLocation;
beforeEach(() => {
  jest.clearAllMocks();
});

test('finishing while Android is checking permission prevents a late prompt or start', async () => {
  jest.mocked(PermissionsAndroid.check).mockResolvedValue(false);
  const stop = locationWatch(true, '{}')(jest.fn());
  stop();
  await Promise.resolve();
  expect(PermissionsAndroid.requestMultiple).not.toHaveBeenCalled();
  expect(bridge.start).not.toHaveBeenCalled();
  expect(mockRemove).toHaveBeenCalled();
});

test('requests precise access and drops late native events from a previous session', async () => {
  jest.mocked(PermissionsAndroid.check).mockResolvedValue(false);
  const receive = jest.fn();
  const stop = locationWatch(true, '{}')(receive);
  await Promise.resolve();
  await Promise.resolve();
  expect(PermissionsAndroid.requestMultiple).toHaveBeenCalledWith([
    'coarse',
    'fine',
  ]);
  const token = bridge.start.mock.calls[0][0];
  stop();
  expect(bridge.stop).toHaveBeenCalledWith(token);
  const close = locationWatch(false, '{}')(receive);
  mockReceive({ session: token, status: 'denied' });
  expect(receive).not.toHaveBeenCalled();
  mockReceive({
    session: bridge.start.mock.calls[1][0],
    status: 'approximate',
  });
  expect(receive).toHaveBeenCalledTimes(1);
  close();
});

test('routes Android provider errors to location settings and permission errors to the app', async () => {
  await openLocationSettings(true);
  expect(Linking.sendIntent).toHaveBeenCalledWith(
    'android.settings.LOCATION_SOURCE_SETTINGS',
  );
  await openLocationSettings(false);
  expect(Linking.openSettings).toHaveBeenCalled();
});

test('delegates iOS authorization to Core Location', () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'ios');
  try {
    const stop = locationWatch(true, '{}')(jest.fn());
    expect(bridge.start).toHaveBeenCalledTimes(1);
    expect(PermissionsAndroid.check).not.toHaveBeenCalled();
    stop();
  } finally {
    platform.restore();
  }
});

test.each([
  [false, false, 'Recovery'],
  [true, false, 'Live'],
  [false, true, 'Arrival'],
] as const)(
  'native state running=%s arrived=%s restores %s',
  async (running, arrived, name) => {
    const params = {
      place: {
        id: 'test',
        name: 'Test',
        area: 'Area',
        latitude: 14,
        longitude: 121,
      },
      alarm: { radius: 500, vibration: true, repeat: false },
    };
    bridge.recovery.mockResolvedValueOnce({
      running,
      arrived,
      config: JSON.stringify(params),
    });
    expect(await recoverTrip()).toMatchObject({ name, params });
    expect(bridge.start).not.toHaveBeenCalled();
  },
);
test('clears malformed recovery state without starting location', async () => {
  bridge.recovery.mockResolvedValueOnce({ config: '{"alarm":{}}' });
  expect(await recoverTrip()).toBeNull();
  expect(bridge.clear).toHaveBeenCalled();
  expect(bridge.start).not.toHaveBeenCalled();
});
