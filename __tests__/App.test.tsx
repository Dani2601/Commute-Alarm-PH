import React from 'react';
import { Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { cssInterop, useUnstableNativeVariable } from 'nativewind';
import { Page } from '../src/components/ui';
import { Root } from '../src/navigation/Root';
import App from '../App';
import { Settings } from '../src/features/settings/Settings';
import { Search } from '../src/features/destinations/Search';
import { makeStore, places } from '../src/store';
import { getDatabase } from '../src/database';
import type { Connection } from '../src/database/migrations';
import { createDatabaseService } from '../src/database/service';

jest.mock('../src/database', () => ({ getDatabase: jest.fn() }));

let sqlite: Connection;
beforeEach(() => {
  jest.useFakeTimers();
  const { DatabaseSync } =
    require('node:process').getBuiltinModule('node:sqlite');
  const { connection } = require('../test/sqlite');
  const db = new DatabaseSync(':memory:');
  sqlite = connection(db);
  const service = createDatabaseService(() => sqlite);
  jest.mocked(getDatabase).mockImplementation(service);
});
afterEach(() => {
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
  expect(
    screen.getByLabelText('Illustrative map, 500 m alarm radius'),
  ).toBeVisible();
  await press('1 km');
  expect(
    screen.getByLabelText('Illustrative map, 1000 m alarm radius'),
  ).toBeVisible();
  expect(screen.getByText('Alert me 1 km before my stop.')).toBeVisible();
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

test('app opens in demo mode and stops offering reminders at 50 m', async () => {
  await render(<App />);
  expect(screen.getByText('Offline demo')).toBeVisible();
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
