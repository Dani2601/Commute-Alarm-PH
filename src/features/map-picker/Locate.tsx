import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LocateFixed } from 'lucide-react-native';
import type { Point } from '../../location/distance';
import { mapPosition } from '../../location/mapPosition';
import { openLocationSettings } from '../../location/native';
import { useText } from '../../language';

export function Locate({ show }: { show: (position: Point) => void }) {
  const t = useText();
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  useFocusEffect(
    useCallback(() => {
      setBusy(false);
      return () => {
        request.current?.abort();
        request.current = null;
      };
    }, []),
  );
  async function locate() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    const fix = await mapPosition(controller.signal);
    if (controller.signal.aborted) return;
    request.current = null;
    setBusy(false);
    if (typeof fix !== 'string') {
      show(fix);
      return;
    }
    if (fix === 'denied')
      Alert.alert(
        t('Current location'),
        t('Allow location access while using ParaPo.'),
        [
          { text: t('Cancel'), style: 'cancel' },
          {
            text: t('Open settings'),
            onPress: () =>
              openLocationSettings(false).catch(() =>
                Alert.alert(t('Open device settings')),
              ),
          },
        ],
      );
    else
      Alert.alert(
        t('Current location'),
        t(
          fix === 'outside'
            ? 'Outside Philippine map coverage'
            : 'Could not get a fresh location. Check GPS and try again.',
        ),
      );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('Show my location')}
      disabled={busy}
      onPress={locate}
      className="absolute bottom-9 right-2 h-12 w-12 items-center justify-center rounded-full bg-primary active:opacity-70"
    >
      {busy ? (
        <ActivityIndicator color="white" />
      ) : (
        <LocateFixed color="white" size={24} />
      )}
    </Pressable>
  );
}
