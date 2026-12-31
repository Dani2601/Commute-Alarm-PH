import * as device from '../src/location/device';
import React from 'react';
import { Alert, AppState, Share, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { cssInterop, useUnstableNativeVariable } from 'nativewind';
import { NativeMap } from '../src/maps/NativeMap';
import { mapPosition } from '../src/location/mapPosition';
import { Page } from '../src/components/ui';
import { Root } from '../src/navigation/Root';
import App from '../App';
import { Settings } from '../src/features/settings/Settings';
import { Search } from '../src/features/destinations/Search';
import { saveSettings } from '../src/store/persistence';
import { makeStore, places } from '../src/store';
import { getDatabase } from '../src/database';
import type { Connection } from '../src/database/migrations';
import { createDatabaseService } from '../src/database/service';

import {
  locationWatch,
  openLocationSettings,
  clearTrip,
  recoverTrip,
} from '../src/location/native';
import type { LocationEvent } from '../src/location/monitor';

jest.mock('../src/location/mapPosition', () => ({ mapPosition: jest.fn() }));
jest.mock('../src/maps/NativeMap', () => ({ NativeMap: jest.fn(() => null) }));
jest.mock('../src/location/native', () => ({
  locationWatch: jest.fn(),
  clearTrip: jest.fn(),
  recoverTrip: jest.fn(),
  openLocationSettings: jest.fn(),
}));

jest.mock('../src/database', () => ({ getDatabase: jest.fn() }));

let sqlite: Connection;
beforeEach(async () => {
  jest.useFakeTimers();
  const { DatabaseSync } =
    require('node:process').getBuiltinModule('node:sqlite');
  const { connection } = require('../test/sqlite');
  const db = new DatabaseSync(':memory:');
  sqlite = connection(db);
  const service = createDatabaseService(() => sqlite);
  jest.mocked(getDatabase).mockImplementation(service);
  jest.mocked(recoverTrip).mockResolvedValue(null);
  await (await service()).profile.save('en');
});
afterEach(() => {
  jest.restoreAllMocks();
  sqlite.close();
  jest.useRealTimers();
});

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

async function renderPreview(children = <Root />) {
  await render(
    <Provider store={makeStore()}>
      <SafeAreaProvider>{children}</SafeAreaProvider>
    </Provider>,
  );
}

async function press(name: string) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

test('search handles no matches and filters by city regardless of case', async () => {
  await renderPreview();
  await press('Set commute alarm');
  const search = screen.getByLabelText('Search destinations');
  await fireEvent.changeText(search, 'Atlantis');
  expect(await screen.findByText('No matches found')).toBeVisible();
  await fireEvent.changeText(search, '  mAKati ');
  expect(await screen.findByText('Ayala MRT Station')).toBeVisible();
  expect(screen.queryByText('Rizal Park')).toBeNull();
  await fireEvent.press(screen.getByText('Ayala MRT Station'));
  expect(screen.getByText('Commute alarm')).toBeVisible();
});

test('a paused trip cannot trigger arrival and a closer reminder halves the radius', async () => {
  await renderPreview();
  await press('Set commute alarm');
  await fireEvent.press(screen.getByText('Rizal Park'));
  expect(screen.getByLabelText('Alarm radius · 500 m')).toBeVisible();
  await press('1 km');
  expect(screen.getByLabelText('Alarm radius · 1000 m')).toBeVisible();
  expect(screen.getByText('Alert within 1 km')).toBeVisible();
  await press('Preview trip');
  expect(screen.getByText('Demo')).toBeVisible();
  expect(screen.getByText('1.8 km')).toBeVisible();
  expect(screen.getByText('Alert within 1 km')).toBeVisible();
  await press('Pause');
  expect(screen.getByText('Preview paused')).toBeVisible();
  expect(screen.queryByText('Preview arrival')).toBeNull();
  await press('Resume');
  await press('Preview arrival');
  expect(screen.getByText('Next reminder at 500 m')).toBeVisible();
  await press('Remind Me Closer');
  expect(screen.getByText('Alert within 500 m')).toBeVisible();
  await press('Preview arrival');
  await press("I'm Here");
  expect(screen.getByText('Recent trips')).toBeVisible();
  await press('View all');
  await press('Completed');
  expect(screen.getAllByText('Rizal Park')).toHaveLength(1);
  await press('Repeat trip to Rizal Park');
  expect(
    screen.getByRole('button', { name: '1 km', selected: true }),
  ).toBeVisible();
});

test('saved places can be added and removed from the alarm form', async () => {
  await renderPreview();
  await fireEvent.press(screen.getByText('Saved Places'));
  await press('Find a place');
  await fireEvent.press(screen.getByText('Rizal Park'));
  await press('Save place');
  expect(
    screen.getByRole('button', { name: 'Remove from saved', selected: true }),
  ).toBeVisible();
  await press('Go back');
  await press('Go back');
  await fireEvent.press(screen.getByText('Rizal Park'));
  await press('Remove from saved');
  await press('Go back');
  expect(screen.getByText('Find a place')).toBeVisible();
  expect(screen.queryByText('Rizal Park')).toBeNull();
});

test('new trips inherit settings and ending a preview records a cancellation', async () => {
  await renderPreview();
  await fireEvent.press(screen.getByText('Settings'));
  await press('100 m');
  await fireEvent(screen.getByLabelText('Repeat alarm'), 'valueChange', true);
  await fireEvent(screen.getByLabelText('Vibration'), 'valueChange', false);
  await fireEvent.press(screen.getByText('Home'));
  await press('Work, Bonifacio High Street');
  expect(screen.getByLabelText('Repeat alarm')).toHaveProp('value', true);
  expect(screen.getByLabelText('Vibration')).toHaveProp('value', false);
  await press('Preview trip');
  expect(screen.getByText('Alert within 100 m')).toBeVisible();
  await press('End preview');
  await fireEvent.press(screen.getByText('Trip History'));
  await press('Cancelled');
  expect(screen.getByText('Bonifacio High Street')).toBeVisible();
  expect(screen.queryByText('Ayala MRT Station')).toBeNull();
  await press('Completed');
  expect(screen.queryByText('Bonifacio High Street')).toBeNull();
});

test('dark mode changes NativeWind colors through Settings', async () => {
  // NativeWind skips built-in component registration under Jest.
  cssInterop(View, { className: 'style' });
  function Palette() {
    const ink = useUnstableNativeVariable('--ink');
    const surface = useUnstableNativeVariable('--card');
    return <Text>{ink + ' ' + surface}</Text>;
  }
  await renderPreview(
    <NavigationContainer>
      <View>
        <Settings />
        <Page>
          <Palette />
        </Page>
      </View>
    </NavigationContainer>,
  );
  expect(screen.getByText('#101828 #FFFFFF')).toBeOnTheScreen();
  await fireEvent(screen.getByLabelText('Dark mode'), 'valueChange', true);
  expect(screen.getByText('#FAFCFF #162338')).toBeOnTheScreen();
});

test('app opens offline and stops offering reminders at 50 m', async () => {
  await render(<App />);
  expect(screen.getByText('Offline GPS')).toBeVisible();
  await press('School, UP Diliman');
  await press('100 m');
  await press('Preview trip');
  await press('Preview arrival');
  await press('Remind Me Closer');
  expect(screen.getByText('Alert within 50 m')).toBeVisible();
  await press('Preview arrival');
  expect(screen.queryByText('Remind Me Closer')).toBeNull();
  expect(screen.getByText("I'm Here")).toBeVisible();
});

test('search clears recent choices and remembers sample map selections', async () => {
  await renderPreview();
  await press('Set commute alarm');
  await press('Clear');
  expect(screen.queryByText('Recent searches')).toBeNull();
  await press('Pick on map');
  await fireEvent.press(screen.getByText('UP Diliman'));
  await press('Use destination');
  await press('Go back');
  await press('Back to list');
  expect(screen.getByText('Recent searches')).toBeVisible();
  await fireEvent.changeText(
    screen.getByLabelText('Search destinations'),
    'Atlantis',
  );
  await screen.findByText('No matches found');
  await press('Clear search');
  expect(screen.getByText('Popular destinations')).toBeVisible();
});

test('offline list shows loading and retries a failed read', async () => {
  let rejectLoad!: () => void;
  const pending = new Promise<typeof places>((_, reject) => {
    rejectLoad = reject;
  });
  const load = jest.fn().mockReturnValueOnce(pending).mockResolvedValue(places);
  await renderPreview(
    <NavigationContainer>
      <Search load={load} />
    </NavigationContainer>,
  );
  expect(screen.getByText('Loading destinations…')).toBeVisible();
  rejectLoad();
  expect(await screen.findByText('Can’t load destinations')).toBeVisible();
  await press('Try again');
  expect(await screen.findByText('Popular destinations')).toBeVisible();
});

test('removing all bookmarks leaves shortcuts and a way to find places', async () => {
  const db = await getDatabase();
  await db.savedPlaces.save(places[1].id);
  await db.savedPlaces.save(places[0].id);
  await renderPreview();
  await fireEvent.press(screen.getByText('Saved Places'));
  for (const name of ['Ayala MRT Station', 'SM Mall of Asia']) {
    await fireEvent.press(screen.getByText(name));
    await press('Remove from saved');
    await press('Go back');
  }
  expect(screen.getByText('No saved places yet')).toBeVisible();
  await press('School, UP Diliman');
  expect(screen.getByText('Commute alarm')).toBeVisible();
});

test('typing debounces reads and ignores late results for an older query', async () => {
  let resolveOld!: (value: typeof places) => void;
  const older = new Promise<typeof places>(resolve => {
    resolveOld = resolve;
  });
  const load = jest.fn(async (term: string) =>
    term === 'pas' ? older : term === 'mak' ? [places[1]] : places,
  );
  await renderPreview(
    <NavigationContainer>
      <Search load={load} />
    </NavigationContainer>,
  );
  const field = screen.getByLabelText('Search destinations');
  await fireEvent.changeText(field, 'pa');
  await fireEvent.changeText(field, 'pas');
  expect(load).toHaveBeenCalledTimes(1);
  await act(async () => {
    jest.advanceTimersByTime(250);
  });
  expect(load).toHaveBeenLastCalledWith('pas');
  await fireEvent.changeText(field, 'mak');
  await act(async () => {
    jest.advanceTimersByTime(250);
  });
  expect(screen.getByText('Ayala MRT Station')).toBeVisible();
  await act(async () => {
    resolveOld([places[0]]);
  });
  expect(screen.queryByText('SM Mall of Asia')).toBeNull();
  expect(screen.getByText('Ayala MRT Station')).toBeVisible();
});

test('a catalog result reaches alarm setup and history with its ID and coordinates', async () => {
  await getDatabase();
  const place = {
    ...places[1],
    id: 'catalog-only',
    name: 'New station',
    latitude: 14.56,
    longitude: 121.08,
  };
  await sqlite.execute(
    'INSERT INTO destinations(id,name,area,latitude,longitude) VALUES(?,?,?,?,?)',
    [place.id, place.name, place.area, place.latitude, place.longitude],
  );
  const store = makeStore();
  await render(
    <Provider store={store}>
      <SafeAreaProvider>
        <Root />
      </SafeAreaProvider>
    </Provider>,
  );
  await press('Set commute alarm');
  await fireEvent.changeText(
    screen.getByLabelText('Search destinations'),
    'New',
  );
  await fireEvent.press(await screen.findByText(place.name));
  expect(screen.getByText('Commute alarm')).toBeVisible();
  await press('Preview trip');
  await press('End preview');
  expect(store.getState().history[0].place).toEqual(place);
});

test('restores bookmarks, defaults and original trip settings after a fresh mount', async () => {
  await renderPreview();
  await fireEvent.press(screen.getByText('Settings'));
  await press('1 km');
  await fireEvent(screen.getByLabelText('Dark mode'), 'valueChange', true);
  await fireEvent(screen.getByLabelText('Vibration'), 'valueChange', false);
  await fireEvent(screen.getByLabelText('Repeat alarm'), 'valueChange', true);
  await fireEvent.press(screen.getByText('Home'));
  await press('School, UP Diliman');
  await press('Save place');
  await press('300 m');
  await press('Preview trip');
  await press('Preview arrival');
  await press('Remind Me Closer');
  await press('Preview arrival');
  await press("I'm Here");
  await press('Work, Bonifacio High Street');
  await press('Preview trip');
  await press('End preview');
  await screen.unmount();
  await renderPreview();
  expect(screen.getByText('Bonifacio High Street')).toBeVisible();
  await fireEvent.press(screen.getByText('Settings'));
  expect(screen.getByLabelText('Dark mode')).toHaveProp('value', true);
  expect(screen.getByLabelText('Vibration')).toHaveProp('value', false);
  expect(screen.getByLabelText('Repeat alarm')).toHaveProp('value', true);
  expect(
    screen.getByRole('button', { name: '1 km', selected: true }),
  ).toBeVisible();
  await fireEvent.press(screen.getByText('Trip History'));
  await press('Cancelled');
  expect(screen.getByText('Bonifacio High Street')).toBeVisible();
  await press('Completed');
  await press('Repeat trip to UP Diliman');
  expect(
    screen.getByRole('button', { name: '300 m', selected: true }),
  ).toBeVisible();
  await press('Remove from saved');
  await screen.unmount();
  await renderPreview();
  await fireEvent.press(screen.getByText('Saved Places'));
  expect(screen.getByText('No saved places yet')).toBeVisible();
});

test('rapid preference writes merge with the last committed settings', async () => {
  const store = makeStore();
  await Promise.all([
    store.dispatch(saveSettings({ dark: true })),
    store.dispatch(saveSettings({ radius: 2000 })),
    store.dispatch(saveSettings({ repeat: true, vibration: false })),
  ]);
  expect(await (await getDatabase()).settings.read()).toEqual({
    dark: true,
    defaults: { radius: 2000, repeat: true, vibration: false },
  });
});

test('a failed startup can retry without overwriting existing data', async () => {
  const db = await getDatabase();
  await db.savedPlaces.save(places[3].id);
  jest
    .spyOn(db.settings, 'read')
    .mockRejectedValueOnce(new Error('unavailable'));
  await renderPreview();
  expect(screen.getByText('Couldn’t load your saved data')).toBeVisible();
  await press('Try again');
  await fireEvent.press(screen.getByText('Saved Places'));
  expect(screen.getByText('Rizal Park')).toBeVisible();
});

test('failed writes leave controls unchanged and allow a trip retry', async () => {
  const db = await getDatabase();
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(db.savedPlaces, 'save').mockRejectedValueOnce(new Error('full'));
  jest.spyOn(db.settings, 'update').mockRejectedValueOnce(new Error('full'));
  jest.spyOn(db.history, 'add').mockRejectedValueOnce(new Error('full'));
  await renderPreview();
  await fireEvent.press(screen.getByText('Settings'));
  await press('300 m');
  expect(
    screen.getByRole('button', { name: '500 m', selected: true }),
  ).toBeVisible();
  await fireEvent.press(screen.getByText('Home'));
  await press('School, UP Diliman');
  await press('Save place');
  expect(screen.getByRole('button', { name: 'Save place' })).toBeVisible();
  await press('Preview trip');
  await press('End preview');
  expect(screen.getByText('Trip preview')).toBeVisible();
  expect(alert).toHaveBeenCalledTimes(3);
  await press('End preview');
  expect(await db.history.list()).toHaveLength(1);
});

test('clearing history requires confirmation and keeps bookmarks', async () => {
  const db = await getDatabase();
  await db.savedPlaces.save(places[3].id);
  await db.history.add({
    place: places[3],
    alarm: makeStore().getState().defaults,
    status: 'Completed',
    endedAt: 10,
  });
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await renderPreview();
  await press('View all');
  await press('Clear trip history');
  expect(await db.history.list()).toHaveLength(1);
  await act(async () => {
    await alert.mock.calls[0][2]
      ?.find(b => b.text === 'Clear history')
      ?.onPress?.();
  });
  expect(screen.getByText('Your trips will appear here.')).toBeVisible();
  expect(await db.history.list()).toHaveLength(0);
  expect(await db.savedPlaces.list()).toEqual([places[3]]);
});

test('a pending trip write blocks repeated completion and reminder actions', async () => {
  const db = await getDatabase();
  let release!: () => void;
  const pending = new Promise<void>(resolve => {
    release = resolve;
  });
  const add = db.history.add;
  const write = jest
    .spyOn(db.history, 'add')
    .mockImplementationOnce(async trip => {
      await pending;
      return add(trip);
    });
  await renderPreview();
  await press('School, UP Diliman');
  await press('Preview trip');
  await press('Preview arrival');
  const completing = press("I'm Here");
  // Let the press event finish rendering while its database promise is pending.
  await jest.advanceTimersByTimeAsync(0);
  expect(screen.getByRole('button', { name: "I'm Here" })).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Remind Me Closer' }),
  ).toBeDisabled();
  await act(async () => {
    release();
    await completing;
  });
  expect(write).toHaveBeenCalledTimes(1);
  expect(await db.history.list()).toHaveLength(1);
});

test('removal from the saved places menu survives a fresh store', async () => {
  const db = await getDatabase();
  await db.savedPlaces.save(places[1].id);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await renderPreview();
  await fireEvent.press(screen.getByText('Saved Places'));
  await press('Manage Ayala MRT Station');
  await act(async () => {
    await alert.mock.calls[0][2]
      ?.find(b => b.text === 'Remove from saved')
      ?.onPress?.();
  });
  expect(await db.savedPlaces.list()).toEqual([]);
  await screen.unmount();
  await renderPreview();
  await fireEvent.press(screen.getByText('Saved Places'));
  expect(screen.getByText('No saved places yet')).toBeVisible();
});

test('location is opt-in and previews never start a watch', async () => {
  jest.mocked(locationWatch).mockClear();
  await renderPreview();
  await press('School, UP Diliman');
  await press('Start live trip');
  expect(screen.getByText('Trip alerts')).toBeVisible();
  await press('Cancel');
  await press('Preview trip');
  expect(locationWatch).not.toHaveBeenCalled();
});

async function startLive() {
  let send!: (event: LocationEvent) => void;
  const stop = jest.fn();
  jest.mocked(locationWatch).mockImplementation(() => receive => {
    send = receive;
    return stop;
  });
  await renderPreview();
  await press('School, UP Diliman');
  await press('Start live trip');
  await press('Continue');
  expect(locationWatch).toHaveBeenLastCalledWith(true, expect.any(String));
  return {
    stop,
    emit: (event: LocationEvent) =>
      act(async () => {
        send(event);
      }),
  };
}

test('live trip retries permission, pauses, arrives and keeps the original radius', async () => {
  const { stop, emit } = await startLive();
  jest.mocked(openLocationSettings).mockResolvedValue(undefined);
  await emit({ status: 'disabled' });
  await press('Open settings');
  expect(openLocationSettings).toHaveBeenCalledWith(true);
  await press('Retry');
  expect(stop).toHaveBeenCalled();
  await emit({ status: 'denied' });
  await press('Open settings');
  expect(openLocationSettings).toHaveBeenCalledWith(false);
  await press('Retry');
  const fix = {
    ...places[2],
    status: 'fix' as const,
    timestamp: Date.now(),
    accuracy: 10,
  };
  await emit({ ...fix, latitude: fix.latitude + 0.012 });
  expect(screen.getByText('1.3 km')).toBeVisible();
  await press('Pause');
  await emit({ ...fix, timestamp: Date.now() + 1 });
  expect(screen.getByText('Trip paused')).toBeVisible();
  await press('Resume');
  expect(locationWatch).toHaveBeenLastCalledWith(false, expect.any(String));
  await emit({ ...fix, accuracy: 150, timestamp: Date.now() });
  expect(screen.getByText(/Weak GPS/)).toBeVisible();
  await emit({ ...fix, timestamp: Date.now() + 1 });
  expect(screen.getByText('Within range')).toBeVisible();
  await press('Remind Me Closer');
  expect(screen.getByText('Alert within 250 m')).toBeVisible();
  await emit({ ...fix, timestamp: Date.now() });
  await press("I'm Here");
  expect(await (await getDatabase()).history.list()).toMatchObject([
    { status: 'Completed', alarm: { radius: 500 } },
  ]);
});

test('ending a live trip stops listening and records cancellation', async () => {
  const { stop } = await startLive();
  await press('End trip');
  expect(stop).toHaveBeenCalled();
  expect(await (await getDatabase()).history.list()).toMatchObject([
    { status: 'Cancelled' },
  ]);
});

test('backgrounding keeps native tracking and presents arrival on return', async () => {
  const events = jest.spyOn(AppState, 'addEventListener');
  const { stop, emit } = await startLive();
  const change = events.mock.calls
    .filter(([event]) => event === 'change')
    .at(-1)?.[1];
  expect(change).toBeDefined();
  await act(async () => {
    change?.('background');
  });
  expect(stop).not.toHaveBeenCalled();
  await emit({ status: 'arrived' });
  expect(screen.queryByText('Within range')).toBeNull();
  await act(async () => {
    change?.('active');
  });
  expect(screen.getByText('Within range')).toBeVisible();
  expect(stop).toHaveBeenCalledTimes(1);
});

test('first launch saves Filipino without starting a location watch', async () => {
  jest.mocked(locationWatch).mockClear();
  await sqlite.execute('UPDATE settings SET language=NULL');
  await renderPreview();
  await press('Filipino');
  await press('Magsimula');
  expect(screen.getByText('Magtakda ng alarma')).toBeVisible();
  expect(await (await getDatabase()).profile.language()).toBe('fil');
  expect(locationWatch).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('Mga Setting'));
  await press('English');
  expect(screen.getByText('Language')).toBeVisible();
});

test('a stopped trip waits for explicit recovery and supports cancellation', async () => {
  jest.mocked(locationWatch).mockClear();
  jest.mocked(clearTrip).mockClear();
  jest.mocked(recoverTrip).mockResolvedValueOnce({
    name: 'Recovery',
    params: {
      place: places[1],
      alarm: { radius: 500, repeat: false, vibration: true },
    },
  });
  await renderPreview();
  expect(screen.getByText('Resume trip?')).toBeVisible();
  expect(locationWatch).not.toHaveBeenCalled();
  await press('End trip');
  expect(clearTrip).toHaveBeenCalled();
  expect(await (await getDatabase()).history.list()).toMatchObject([
    { status: 'Cancelled' },
  ]);
});

test('blocked notifications and low power are visible', async () => {
  const { emit } = await startLive();
  await emit({ status: 'notifications' });
  expect(screen.getByText(/Enable notifications/)).toBeVisible();
  await press('Retry');
  await emit({
    ...places[1],
    status: 'fix',
    timestamp: Date.now(),
    accuracy: 5,
    lowBattery: true,
  });
  expect(screen.getByText(/Low power/)).toBeVisible();
});

test('map renderer failure leaves GPS and arrival actions available when the online map fails', async () => {
  const { emit } = await startLive();
  const props = jest.mocked(NativeMap).mock.calls.at(-1)![0];
  await act(async () => {
    props.fail();
  });
  expect(screen.getByText(/Map unavailable/)).toBeVisible();
  await press('Try again');
  expect(screen.queryByText(/Map unavailable/)).toBeNull();
  await act(async () => {
    jest.mocked(NativeMap).mock.calls.at(-1)![0].fail();
  });
  const fix = {
    ...places[2],
    status: 'fix' as const,
    timestamp: Date.now(),
    accuracy: 5,
  };
  await emit({ ...fix, accuracy: 150 });
  expect(screen.getByText(/Weak GPS/)).toBeVisible();
  await emit({ ...fix, timestamp: Date.now() + 1 });
  expect(screen.getByText('Within range')).toBeVisible();
  await emit({ status: 'arrived' });
  await press("I'm Here");
  expect(await (await getDatabase()).history.list()).toHaveLength(1);
  expect(screen.getByText('Recent trips')).toBeVisible();
});

test('settings no longer offers offline map downloads', async () => {
  await renderPreview();
  await fireEvent.press(screen.getByText('Settings'));
  expect(screen.getByText('Alarm defaults')).toBeVisible();
  expect(screen.queryByText('Offline maps')).toBeNull();
});

test('a dropped stop can be named, saved and previewed without a GPS watch', async () => {
  jest.mocked(locationWatch).mockClear();
  await renderPreview();
  await press('Set commute alarm');
  await press('Pick on map');
  const point = { longitude: 123.897, latitude: 10.313 };
  await act(async () =>
    jest.mocked(NativeMap).mock.calls.at(-1)?.[0].drop?.(point),
  );
  await fireEvent.changeText(screen.getByLabelText('Stop name'), 'Cebu stop');
  await press('Save place');
  expect(screen.getByText('Saved')).toBeVisible();
  await press('Use destination');
  await press('Preview trip');
  expect(screen.getByText('Cebu stop')).toBeVisible();
  expect(screen.getByText('Simulated distance')).toBeVisible();
  await act(async () => {
    jest.advanceTimersByTime(3000);
  });
  expect(screen.getByText('1.25 km')).toBeVisible();
  await press('Pause');
  await act(async () => {
    jest.advanceTimersByTime(3000);
  });
  expect(screen.getByText('1.25 km')).toBeVisible();
  await press('Resume');
  await press('Preview arrival');
  await press("I'm Here");
  const db = await getDatabase();
  expect((await db.savedPlaces.list())[0]).toMatchObject({
    ...point,
    name: 'Cebu stop',
  });
  expect((await db.history.list())[0].place).toMatchObject(point);
  expect(locationWatch).not.toHaveBeenCalled();
});

test('picker searches streets and places without starting GPS', async () => {
  jest.mocked(mapPosition).mockClear();
  await renderPreview();
  await press('Set commute alarm');
  await press('Pick on map');
  const field = screen.getByLabelText('Search places or streets');
  await fireEvent.changeText(field, 'Cebu South Coastal Road');
  expect(await screen.findByText('Cebu South Coastal Road')).toBeVisible();
  await fireEvent.changeText(field, 'ayala center cebu');
  await fireEvent.press(await screen.findByText('Ayala Center Cebu'));
  expect(screen.getByLabelText('Stop name')).toHaveDisplayValue(
    'Ayala Center Cebu',
  );
  expect(mapPosition).not.toHaveBeenCalled();
  await press('Use destination');
  expect(screen.getByText('Commute alarm')).toBeVisible();
});

test('location is opt-in and does not replace a selected stop', async () => {
  const point = { longitude: 123.897, latitude: 10.313 };
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest
    .mocked(mapPosition)
    .mockResolvedValueOnce('denied')
    .mockResolvedValueOnce(point);
  await renderPreview();
  await press('Set commute alarm');
  await press('Pick on map');
  await fireEvent.changeText(
    screen.getByLabelText('Search places or streets'),
    'Cebu City',
  );
  await fireEvent.press(await screen.findByText('Cebu City'));
  await press('Show my location');
  expect(alert).toHaveBeenCalledWith(
    'Current location',
    expect.any(String),
    expect.any(Array),
  );
  await press('Show my location');
  expect(jest.mocked(NativeMap).mock.calls.at(-1)?.[0].position).toEqual(point);
  expect(screen.getByLabelText('Stop name')).toHaveDisplayValue('Cebu City');
});

test('readiness reports battery and permissions without starting a watch', async () => {
  jest.mocked(locationWatch).mockClear();
  jest
    .spyOn(device, 'readDevice')
    .mockResolvedValue({
      gps: true,
      precise: true,
      battery: 78,
      notifications: false,
      running: false,
    });
  const settings = jest
    .spyOn(device, 'deviceSettings')
    .mockResolvedValue(undefined);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await renderPreview();
  expect(await screen.findByText('78%')).toBeVisible();
  expect(screen.getByText('Notifications off')).toBeVisible();
  await press('Trip readiness');
  await alert.mock.calls
    .at(-1)?.[2]
    ?.find(a => a.text === 'Open settings')
    ?.onPress?.();
  expect(settings).toHaveBeenCalledWith(false);
  expect(locationWatch).not.toHaveBeenCalled();
});

test('custom alarm and sound are previewed and saved with a trip independently of defaults', async () => {
  const sample = jest.spyOn(device, 'playSample').mockImplementation(() => {});
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await renderPreview();
  await press('School, UP Diliman');
  const radius = screen.getByLabelText('Custom radius in meters');
  await fireEvent.changeText(radius, '49');
  expect(screen.getByText(/Enter 50/)).toBeVisible();
  await fireEvent.changeText(radius, '750');
  expect(screen.getByText('Alert within 750 m')).toBeVisible();
  await press('Alarm sound');
  await act(async () => {
    alert.mock.calls
      .at(-1)?.[2]
      ?.find(a => a.text === 'Chime')
      ?.onPress?.();
  });
  await press('Preview sound');
  expect(sample).toHaveBeenCalledWith('chime');
  await press('Preview trip');
  await press('End preview');
  const db = await getDatabase();
  expect((await db.history.list())[0].alarm).toMatchObject({
    radius: 750,
    sound: 'chime',
  });
  expect((await db.settings.read()).defaults.radius).toBe(500);
  await fireEvent.press(screen.getByText('Trip History'));
  await press('Delete trip UP Diliman');
  await press('Cancel');
  expect(await db.history.list()).toHaveLength(1);
  await press('Delete trip UP Diliman');
  await press('Delete trip');
  expect(await db.history.list()).toHaveLength(0);
});

test('edit a shortcut, change its location and keep the named icon after restart', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await renderPreview();
  await press('Edit shortcuts');
  await act(async () => {
    alert.mock.calls
      .at(-1)?.[2]
      ?.find(a => a.text === 'Work')
      ?.onPress?.();
  });
  await press('Change location');
  await press('Ayala MRT Station');
  await press('Use destination');
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Office');
  await press('Icon Heart');
  await press('Save changes');
  expect(await screen.findByLabelText('Work, Office')).toBeVisible();
  await screen.unmount();
  await render(<App />);
  await press('Work, Office');
  expect(screen.getByText('Office')).toBeVisible();
  const db = await getDatabase();
  expect((await db.savedPlaces.list())[0]).toMatchObject({
    icon: 'Heart',
    shortcut: 'Work',
    latitude: places[1].latitude,
  });
});

test('wake hides an expired position even if JS timers were suspended', async () => {
  const events = jest.spyOn(AppState, 'addEventListener');
  const { emit, stop } = await startLive();
  const change = events.mock.calls
    .filter(([event]) => event === 'change')
    .at(-1)![1];
  const fix = {
    ...places[2],
    latitude: places[2].latitude + 0.012,
    accuracy: 5,
    status: 'fix' as const,
    timestamp: Date.now(),
    interval: 2000,
  };
  await emit(fix);
  expect(screen.getByText('1.3 km')).toBeVisible();
  await act(async () => {
    change('background');
  });
  jest.setSystemTime(fix.timestamp + 18000);
  await act(async () => {
    change('active');
  });
  expect(screen.getByText(/No recent GPS signal/)).toBeVisible();
  expect(screen.queryByText('1.3 km')).toBeNull();
  expect(stop).not.toHaveBeenCalled();
  await emit({ ...fix, timestamp: Date.now() });
  expect(screen.getByText('1.3 km')).toBeVisible();
});

test('resume ignores another stop’s snapshot and recovers a missed arrival offline', async () => {
  const events = jest.spyOn(AppState, 'addEventListener');
  const { stop } = await startLive();
  const change = events.mock.calls
    .filter(([event]) => event === 'change')
    .at(-1)![1];
  const alarm = { radius: 500, vibration: true, repeat: false };
  await act(async () => {
    jest.mocked(NativeMap).mock.calls.at(-1)![0].fail();
  });
  for (const [place, radius] of [
    [places[1], 500],
    [places[2], 250],
    [places[2], 500],
  ] as const) {
    await act(async () => {
      change('background');
    });
    jest.mocked(recoverTrip).mockResolvedValueOnce({
      name: 'Arrival',
      params: { place, alarm: { ...alarm, radius }, live: true },
    });
    await act(async () => {
      change('active');
    });
    if (place !== places[2] || radius !== 500) {
      expect(screen.queryByText('Within range')).toBeNull();
      expect(stop).not.toHaveBeenCalled();
    }
  }
  expect(screen.getByText('Within range')).toBeVisible();
  expect(stop).toHaveBeenCalledTimes(1);
  await press("I'm Here");
  expect(await (await getDatabase()).history.list()).toHaveLength(1);
});

test('a stopped monitor on wake clears the active distance and offers explicit retry', async () => {
  const events = jest.spyOn(AppState, 'addEventListener');
  const { emit, stop } = await startLive();
  const change = events.mock.calls
    .filter(([event]) => event === 'change')
    .at(-1)![1];
  await emit({
    ...places[2],
    latitude: places[2].latitude + 0.012,
    accuracy: 5,
    status: 'fix',
    timestamp: Date.now(),
  });
  expect(screen.getByText('1.3 km')).toBeVisible();
  await act(async () => {
    change('background');
  });
  jest.mocked(recoverTrip).mockResolvedValueOnce({
    name: 'Recovery',
    params: {
      place: places[2],
      alarm: { radius: 500, vibration: true, repeat: false },
    },
  });
  await act(async () => {
    change('active');
  });
  expect(screen.queryByText('1.3 km')).toBeNull();
  expect(screen.getByText(/Location unavailable/)).toBeVisible();
  expect(stop).not.toHaveBeenCalled();
  await press('Retry');
  expect(stop).toHaveBeenCalledTimes(1);
  await emit({ status: 'approximate' });
  expect(screen.getByText('Open settings')).toBeVisible();
  await press('Retry');
  await emit({ status: 'arrived' });
  expect(screen.getByText('Within range')).toBeVisible();
});

test('development diagnostics share only aggregate data and survive live arrival', async () => {
  const sample = {
    battery: 82,
    running: true,
    precise: true,
    gps: true,
    notifications: true,
  };
  const read = jest.spyOn(device, 'readDevice').mockResolvedValue(sample);
  const share = jest
    .spyOn(Share, 'share')
    .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
  const { emit } = await startLive();
  const fix = {
    ...places[2],
    latitude: 14.66693,
    accuracy: 5,
    speed: 10,
    status: 'fix' as const,
  };
  await emit({ ...fix, timestamp: Date.now() - 5000 });
  await emit({ ...fix, timestamp: Date.now() });
  expect(screen.queryByText('Coordinates')).toBeNull();
  read.mockResolvedValue({ ...sample, battery: 80 });
  await press('Trip diagnostics');
  expect(screen.getByText(/14.66693,/)).toBeVisible();
  expect(screen.getByText('36 km/h')).toBeVisible();
  expect(screen.getByText('5.0 s')).toBeVisible();
  expect(screen.getByText('82% → 80%')).toBeVisible();
  await press('Share report');
  const live = share.mock.calls[0][0].message!;
  expect(live).not.toMatch(
    /14\.66693|121\.06485|latitude|longitude|UP Diliman|timestamp|position/i,
  );
  expect(JSON.parse(live)).toMatchObject({
    gpsUpdates: 2,
    lastGapSeconds: 5,
    speedKmh: 36,
    arrivals: 0,
    deviceBatteryDropPoints: 2,
  });
  await emit({ status: 'weak' });
  expect(screen.queryByText(/14.66693,/)).toBeNull();
  read.mockResolvedValue({ ...sample, running: false, battery: 79 });
  await emit({ status: 'arrived' });
  await press('Trip diagnostics');
  expect(screen.getByText('Stopped')).toBeVisible();
  expect(screen.queryByText('Coordinates')).toBeNull();
  await press('Share report');
  const arrival = JSON.parse(share.mock.calls[1][0].message!);
  expect(arrival).toMatchObject({
    arrivals: 1,
    weakReadings: 1,
    deviceBatteryDropPoints: 3,
    monitorRunning: false,
  });
  expect(arrival).not.toHaveProperty('remainingM');
  await press('Remind Me Closer');
  await press('Trip diagnostics');
  await press('Share report');
  expect(JSON.parse(share.mock.calls[2][0].message!)).toMatchObject({
    radiusM: 250,
    arrivals: 0,
    gpsUpdates: 0,
  });
});

test('simulated preview never shows diagnostics', async () => {
  await renderPreview();
  await press('School, UP Diliman');
  await press('Preview trip');
  expect(screen.queryByText('Trip diagnostics')).toBeNull();
  await press('Preview arrival');
  expect(screen.queryByText('Trip diagnostics')).toBeNull();
});
