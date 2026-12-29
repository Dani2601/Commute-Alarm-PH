import { configureStore, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { useSelector } from 'react-redux';

export const places = [
  { name: 'SM Mall of Asia', area: 'Pasay City' },
  { name: 'Ayala MRT Station', area: 'Makati City' },
  { name: 'UP Diliman', area: 'Quezon City' },
  { name: 'Rizal Park', area: 'Ermita, Manila' },
  { name: 'Araneta City', area: 'Cubao, Quezon City' },
  { name: 'Bonifacio High Street', area: 'BGC, Taguig' },
  { name: 'Katipunan Station', area: 'Quezon City' },
  { name: 'Manila Cathedral', area: 'Intramuros, Manila' },
];
export type Place = (typeof places)[number];
export type Alarm = { radius: number; vibration: boolean; repeat: boolean };
const defaults: Alarm = { radius: 500, vibration: true, repeat: false };
const preview = createSlice({
  name: 'preview',
  initialState: {
    defaults,
    dark: false,
    saved: [places[4], places[5], places[2]],
    history: [places[1], places[0], places[2]],
  },
  reducers: {
    updateDefaults(state, action: PayloadAction<Alarm>) {
      state.defaults = action.payload;
    },
    toggleDark(state) {
      state.dark = !state.dark;
    },
    toggleSaved(state, { payload }: PayloadAction<Place>) {
      const i = state.saved.findIndex(p => p.name === payload.name);
      if (i === -1) {
        state.saved.push(payload);
      } else {
        state.saved.splice(i, 1);
      }
    },
    finish(state, { payload }: PayloadAction<Place>) {
      state.history.unshift(payload);
    },
  },
});
export const { updateDefaults, toggleDark, toggleSaved, finish } =
  preview.actions;
export const makeStore = () => configureStore({ reducer: preview.reducer });
export const store = makeStore();
export const usePreview =
  useSelector.withTypes<ReturnType<typeof store.getState>>();
