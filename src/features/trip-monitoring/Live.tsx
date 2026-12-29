import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import {
  Bell,
  Info,
  LocateFixed,
  Pause,
  Play,
  Square,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Routes } from '../../navigation/types';
import { Page, Button } from '../../components/ui';
import { PreviewMap } from '../../components/PreviewMap';
import { useColors } from '../../theme';
import { formatDistance } from '../../location/distance';
import { useLiveTrip } from '../../location/useLiveTrip';
import { openLocationSettings } from '../../location/native';
import { useFinishTrip } from './useFinishTrip';

const messages = {
  waiting: 'Finding your location…',
  denied: 'Allow location access while using ParaPo.',
  restricted: 'Location access is restricted on this device.',
  approximate: 'Enable precise location for ParaPo to detect your stop.',
  disabled: 'Turn on Location Services in device settings.',
  unavailable: 'Location unavailable. Check your GPS and try again.',
  weak: 'Weak GPS signal. Move to an open area for a better reading.',
  stale: 'No recent GPS signal. Waiting for a fresh reading.',
};

export function Live({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'Live'>) {
  const { place, alarm, originalAlarm = alarm } = route.params;
  const [paused, setPaused] = useState(false);
  const { finish, saving } = useFinishTrip();
  const { running, reading, retry } = useLiveTrip(
    place,
    alarm.radius,
    paused || saving,
  );
  const arrived = useRef(false);
  const c = useColors();
  useEffect(() => {
    if (running && reading.status === 'arrived' && !arrived.current) {
      arrived.current = true;
      navigation.replace('Arrival', {
        place,
        alarm,
        originalAlarm,
        live: true,
      });
    }
  }, [reading, running, navigation, place, alarm, originalAlarm]);
  const fix = running && 'meters' in reading ? reading : null;
  const status = reading.status;
  const needsSettings =
    status === 'disabled' ||
    status === 'denied' ||
    status === 'approximate' ||
    status === 'restricted';
  const PauseIcon = paused ? Play : Pause;
  return (
    <Page
      title="Live trip"
      back
      live
      badge={
        <Text
          className={
            'rounded-full px-3 py-1 font-poppins-semi text-[12px] ' +
            (fix ? 'bg-green-700 text-white' : 'bg-tint text-ink')
          }
        >
          {paused ? 'Paused' : fix ? 'GPS active' : 'GPS pending'}
        </Text>
      }
    >
      <View>
        <PreviewMap radius={alarm.radius} remaining={fix?.meters} live />
        <Text className="absolute bottom-3 right-3 rounded-lg bg-surface px-2 py-1 font-poppins-medium text-[11px] text-ink">
          Illustrative map
        </Text>
      </View>
      <View className="gap-4 rounded-panel border border-divider bg-surface p-4">
        <View>
          <Text className="font-poppins-bold text-[22px] text-ink">
            {place.name}
          </Text>
          <Text className="font-poppins text-[15px] text-muted">
            {place.area}
          </Text>
        </View>
        <View>
          <Text className="font-poppins-bold text-[46px] leading-[56px] text-ink">
            {fix ? formatDistance(fix.meters) : '—'}
          </Text>
          <Text className="font-poppins-medium text-[15px] text-muted">
            Straight-line distance
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <LocateFixed color={c.ink} size={21} />
          <Text
            accessibilityLiveRegion="polite"
            className="flex-1 font-poppins-semi text-[15px] text-ink"
          >
            {paused
              ? 'Trip paused'
              : saving
              ? 'Saving trip…'
              : fix
              ? 'GPS accuracy ±' + Math.ceil(fix.accuracy) + ' m'
              : status in messages
              ? messages[status as keyof typeof messages]
              : messages.waiting}
          </Text>
        </View>
        {running && !fix && status !== 'waiting' && (
          <View className="gap-2">
            {needsSettings && (
              <Button
                title="Open settings"
                onPress={() =>
                  openLocationSettings(status === 'disabled').catch(() =>
                    Alert.alert(
                      'Open device settings',
                      'Check Location Services and allow precise location for ParaPo.',
                    ),
                  )
                }
              />
            )}
            <Button title="Retry" secondary onPress={retry} />
          </View>
        )}
        <View className="flex-row items-center gap-2">
          <Bell color={c.ink} size={21} />
          <Text className="flex-1 font-poppins-semi text-[15px] text-ink">
            Alert within {formatDistance(alarm.radius)}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Info color={c.muted} size={20} />
          <Text className="flex-1 font-poppins text-[14px] text-muted">
            Keep this screen open. Visual alert only.
          </Text>
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            className={control}
            onPress={() => setPaused(value => !value)}
          >
            <PauseIcon size={18} color={c.accent} />
            <Text className="font-poppins-semi text-[14px] text-accent">
              {paused ? 'Resume' : 'Pause'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            className={control}
            onPress={() =>
              finish({ place, alarm: originalAlarm, status: 'Cancelled' })
            }
          >
            <Square size={18} color={c.accent} />
            <Text className="font-poppins-semi text-[14px] text-accent">
              End trip
            </Text>
          </Pressable>
        </View>
      </View>
    </Page>
  );
}
const control =
  'min-h-12 grow basis-[120px] flex-row items-center justify-center gap-2 rounded-xl border border-accent px-2 active:opacity-70';
