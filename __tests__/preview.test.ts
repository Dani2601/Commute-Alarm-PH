import {
  finish,
  makeStore,
  places,
  toggleSaved,
  updateDefaults,
} from '../src/store';
import { distance } from '../src/features/commute-alarm/Preferences';

test('preview changes stay in the current session', () => {
  const store = makeStore(),
    initial = store.getState();
  store.dispatch(toggleSaved(places[3]));
  expect(store.getState().saved).toContain(places[3]);
  store.dispatch(toggleSaved(places[3]));
  expect(store.getState().saved).toEqual(initial.saved);
  store.dispatch(
    finish({
      place: places[6],
      alarm: initial.defaults,
      status: 'Completed',
      endedAt: Date.now(),
    }),
  );
  expect(store.getState().history[0].place).toEqual(places[6]);
  store.dispatch(updateDefaults({ ...initial.defaults, radius: 1000 }));
  expect(distance(store.getState().defaults.radius)).toBe('1 km');
  expect(distance(initial.defaults.radius)).toBe('500 m');
  expect(makeStore().getState()).toEqual(initial);
});
