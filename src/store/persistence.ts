import type { ThunkAction, UnknownAction } from '@reduxjs/toolkit';
import { Alert } from 'react-native';
import { getDatabase } from '../database';
import {
  storageActions,
  type PreviewState,
  type Place,
  type Alarm,
  type TripRecord,
} from './index';

type Database = Awaited<ReturnType<typeof getDatabase>>;
type Queue = <T>(operation: () => Promise<T>) => Promise<T>;
type Operation = ThunkAction<
  Promise<boolean>,
  PreviewState,
  Queue,
  UnknownAction
>;

export const restore: Operation = async dispatch => {
  try {
    const db = await getDatabase();
    const [settings, saved, history, language] = await Promise.all([
      db.settings.read(),
      db.savedPlaces.list(),
      db.history.list(),
      db.profile.language(),
    ]);
    dispatch(
      storageActions.restored({ ...settings, saved, history, language }),
    );
    return true;
  } catch {
    return false;
  }
};

function persist(
  label: string,
  write: (db: Database, state: PreviewState) => Promise<UnknownAction>,
): Operation {
  return (dispatch, getState, enqueue) =>
    enqueue(async () => {
      try {
        const db = await getDatabase();
        const action = await write(db, getState());
        dispatch(action);
        return true;
      } catch {
        Alert.alert(
          'Couldn’t save ' + label,
          'Your changes weren’t saved. Please try again.',
        );
        return false;
      }
    });
}

export function saveLanguage(language: 'en' | 'fil') {
  return persist('language', async db => {
    await db.profile.save(language);
    return storageActions.languageSaved(language);
  });
}

export function saveSettings(patch: Partial<Alarm> & { dark?: boolean }) {
  return persist('settings', async (db, state) => {
    const { dark = state.dark, ...alarm } = patch;
    const defaults = { ...state.defaults, ...alarm };
    await db.settings.update(dark, defaults);
    return storageActions.settingsSaved({ dark, defaults });
  });
}

export function setBookmark(place: Place, saved: boolean) {
  return persist('bookmark changes', async db => {
    if (saved) await db.savedPlaces.save(place);
    else await db.savedPlaces.remove(place.id);
    return storageActions.bookmarkSaved({ place, saved });
  });
}

export function recordTrip(trip: TripRecord) {
  return persist('trip', async db => {
    const id = await db.history.add(trip);
    return storageActions.tripSaved({ ...trip, id });
  });
}

export const clearHistory = persist('history changes', async db => {
  await db.history.clear();
  return storageActions.historyCleared();
});

export function editBookmark(
  previousId: string | undefined,
  destination: Place,
) {
  return persist('bookmark changes', async db => {
    await db.savedPlaces.edit(previousId, destination);
    return storageActions.savedUpdated(await db.savedPlaces.list());
  });
}
export function deleteTrip(id: number) {
  return persist('history changes', async db => {
    await db.history.remove(id);
    return storageActions.tripDeleted(id);
  });
}
