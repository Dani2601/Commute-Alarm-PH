import { makeStore, places, remember, clearRecent } from '../src/store';
import { distance } from '../src/features/commute-alarm/Preferences';

test('new stores start without fabricated saved places or trips', () => {
  const initial = makeStore().getState();
  expect(initial.saved).toEqual([]);
  expect(initial.history).toEqual([]);
  expect(distance(initial.defaults.radius)).toBe('500 m');
  expect(distance(1000)).toBe('1 km');
});

test('recent searches remain session-only', () => {
  const store = makeStore();
  store.dispatch(remember(places[6]));
  expect(store.getState().recent[0]).toEqual(places[6]);
  store.dispatch(clearRecent());
  expect(store.getState().recent).toEqual([]);
  expect(makeStore().getState().recent).toEqual([places[1], places[3]]);
});
