import { useRef, useState } from 'react';
import { useNav } from '../../navigation/types';
import { useAppDispatch, type TripRecord } from '../../store';
import { recordTrip } from '../../store/persistence';

export function useFinishTrip() {
  const dispatch = useAppDispatch();
  const navigation = useNav();
  const pending = useRef(false);
  const [saving, setSaving] = useState(false);
  async function finish(trip: Omit<TripRecord, 'endedAt'>) {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    const saved = await dispatch(recordTrip({ ...trip, endedAt: Date.now() }));
    if (saved) {
      if (navigation.isFocused()) navigation.popToTop();
    } else {
      pending.current = false;
      setSaving(false);
    }
  }
  return { finish, saving };
}
