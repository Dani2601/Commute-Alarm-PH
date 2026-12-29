import { configureStore, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { useSelector } from 'react-redux';

import { places, defaults, Alarm, Place, TripRecord } from '../commute';
export { places } from '../commute';
export type { Alarm, Place, TripRecord } from '../commute';

function sampleTrip(
  place: Place,
  daysAgo: number,
  hour: number,
  minute: number,
  radius: number,
  status: TripRecord['status'],
): TripRecord {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return {
    place,
    alarm: { ...defaults, radius },
    status,
    endedAt: date.setHours(hour, minute, 0, 0),
  };
}
const preview = createSlice({
  name: 'preview',
  initialState: {
    defaults,
    dark: false,
    saved: [places[1], places[0]],
    recent: [places[1], places[3]],
    history: [
      sampleTrip(places[1], 0, 8, 15, 500, 'Completed'),
      sampleTrip(places[0], 0, 7, 20, 300, 'Cancelled'),
      sampleTrip(places[2], 1, 17, 30, 1000, 'Completed'),
    ],
  },
  reducers: {
    updateDefaults(state, action: PayloadAction<Alarm>) {
      state.defaults = action.payload;
    },
    toggleDark(state) {
      state.dark = !state.dark;
    },
    toggleSaved(state, { payload }: PayloadAction<Place>) {
      const i = state.saved.findIndex(p => p.id === payload.id);
      if (i === -1) {
        state.saved.push(payload);
      } else {
        state.saved.splice(i, 1);
      }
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
    finish(state, { payload }: PayloadAction<TripRecord>) {
      state.history.unshift(payload);
    },
  },
});
export const {
  updateDefaults,
  toggleDark,
  toggleSaved,
  remember,
  clearRecent,
  finish,
} = preview.actions;
export const makeStore = () => configureStore({ reducer: preview.reducer });
export const store = makeStore();
export const usePreview =
  useSelector.withTypes<ReturnType<typeof store.getState>>();
