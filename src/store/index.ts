import { configureStore, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { useSelector, useDispatch } from 'react-redux';
import { places, defaults, Alarm, Place, TripRecord } from '../commute';
export { places } from '../commute';
export type { Alarm, Place, TripRecord } from '../commute';

type Stored = {
  language: 'en' | 'fil' | null;
  defaults: Alarm;
  dark: boolean;
  saved: Place[];
  history: TripRecord[];
};
export type PreviewState = Stored & { recent: Place[] };
const initialState: PreviewState = {
  language: null,
  defaults,
  dark: false,
  saved: [],
  history: [],
  recent: [places[1], places[3]],
};

const preview = createSlice({
  name: 'preview',
  initialState,
  reducers: {
    restored(state, { payload }: PayloadAction<Stored>) {
      Object.assign(state, payload);
    },
    languageSaved(state, { payload }: PayloadAction<'en' | 'fil'>) {
      state.language = payload;
    },
    settingsSaved(
      state,
      { payload }: PayloadAction<Pick<Stored, 'dark' | 'defaults'>>,
    ) {
      state.dark = payload.dark;
      state.defaults = payload.defaults;
    },
    bookmarkSaved(
      state,
      {
        payload: { place, saved },
      }: PayloadAction<{ place: Place; saved: boolean }>,
    ) {
      state.saved = state.saved.filter(p => p.id !== place.id);
      if (saved) state.saved.unshift(place);
    },
    remember(state, { payload }: PayloadAction<Place>) {
      state.recent = [
        payload,
        ...state.recent.filter(p => p.id !== payload.id),
      ].slice(0, 3);
    },
    clearRecent(state) {
      state.recent = [];
    },
    tripSaved(state, { payload }: PayloadAction<TripRecord>) {
      state.history.unshift(payload);
    },
    savedUpdated(state, { payload }: PayloadAction<Place[]>) {
      state.saved = payload;
    },
    tripDeleted(state, { payload }: PayloadAction<number>) {
      state.history = state.history.filter(trip => trip.id !== payload);
    },
    historyCleared(state) {
      state.history = [];
    },
  },
});
export const { remember, clearRecent } = preview.actions;
export const storageActions = preview.actions;

export function makeStore() {
  // Serialize writes per store. A failed operation must not block future saves.
  let tail = Promise.resolve();
  function enqueue<T>(operation: () => Promise<T>) {
    const result = tail.then(operation);
    tail = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
  return configureStore({
    reducer: preview.reducer,
    middleware: getDefault => getDefault({ thunk: { extraArgument: enqueue } }),
  });
}
export const store = makeStore();
export const usePreview = useSelector.withTypes<PreviewState>();
export const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>();
