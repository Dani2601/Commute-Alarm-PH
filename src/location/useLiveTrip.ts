import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import type { Routes } from '../navigation/types';
import { usePreview } from '../store';
import { monitor, type Reading } from './monitor';
import { locationWatch, recoverTrip } from './native';

const diagnostics: typeof import('./diagnostics') | undefined = __DEV__
  ? require('./diagnostics')
  : undefined;

export function useLiveTrip(params: Routes['Live'], paused: boolean) {
  const [metrics] = useState(() => diagnostics?.begin());
  useEffect(() => {
    if (metrics)
      diagnostics?.deviceSample().then(sample => {
        metrics.batteryStart = sample.battery;
      });
  }, [metrics]);
  const focused = useIsFocused();
  const filipino = usePreview(s => s.language === 'fil');
  const config = JSON.stringify({ ...params, filipino });
  const [active, setActive] = useState(AppState.currentState !== 'background');
  const [reading, setReading] = useState<Reading>({ status: 'waiting' });
  const [attempt, setAttempt] = useState(0);
  const requested = useRef(false);
  const running = focused && !paused;
  useEffect(() => {
    if (!running) {
      setReading({ status: 'waiting' });
      return;
    }
    const watch = locationWatch(!requested.current, config);
    requested.current = true;
    const tracker = monitor(params.place, params.alarm.radius, watch, next => {
      if (metrics) diagnostics?.record(metrics, next);
      setReading(next);
    });

    // Native monitoring continues while JS sleeps. Reconcile a missed arrival on return.
    const subscription = AppState.addEventListener('change', state => {
      setActive(state === 'active');
      if (state === 'active') {
        const interrupted = tracker.refresh();
        recoverTrip()
          .then(trip => {
            if (!trip || trip.name === 'Live') return;
            const { place, alarm } = trip.params;
            if (
              place.id === params.place.id &&
              place.latitude === params.place.latitude &&
              place.longitude === params.place.longitude &&
              alarm.radius === params.alarm.radius
            ) {
              if (trip.name === 'Arrival') tracker.confirmArrival();
              else interrupted();
            }
          })
          .catch(() => {});
      }
    });
    setActive(AppState.currentState !== 'background');
    return () => {
      subscription.remove();
      tracker.close();
    };
  }, [running, params, config, attempt, metrics]);
  return {
    metrics,
    reading,
    running: running && active,
    retry: () => {
      requested.current = false;
      setAttempt(value => value + 1);
    },
  };
}
