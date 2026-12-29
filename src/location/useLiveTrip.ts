import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import type { Point } from './distance';
import { monitor, type Reading } from './monitor';
import { locationWatch } from './native';

export function useLiveTrip(
  destination: Point,
  radius: number,
  paused: boolean,
) {
  const focused = useIsFocused();
  const [active, setActive] = useState(AppState.currentState !== 'background');
  const [reading, setReading] = useState<Reading>({ status: 'waiting' });
  const [attempt, setAttempt] = useState(0);
  const requested = useRef(false);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background') setActive(false);
      if (state === 'active') setActive(true);
    });
    return () => subscription.remove();
  }, []);
  const running = active && focused && !paused;
  useEffect(() => {
    if (!running) {
      setReading({ status: 'waiting' });
      return;
    }
    const watch = locationWatch(!requested.current);
    requested.current = true;
    return monitor(destination, radius, watch, setReading);
  }, [running, destination, radius, attempt]);
  return {
    reading,
    running,
    retry: () => {
      requested.current = false;
      setAttempt(value => value + 1);
    },
  };
}
