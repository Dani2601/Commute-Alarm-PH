import { useText } from '../../language';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Bell, CircleCheck, Square, Pause, Play } from 'lucide-react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { clearTrip } from '../../location/native';
import { useFinishTrip } from './useFinishTrip';
import { Routes } from '../../navigation/types';
import { Page, Button, DemoBadge } from '../../components/ui';
import { TripMap } from '../../maps/TripMap';
import { simulatedPoint } from '../../maps/geometry';
import { useColors } from '../../theme';
import { distance } from '../commute-alarm/Preferences';

export function Trip({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'Trip'>) {
  const t = useText();
  const { place, alarm, remaining = alarm.radius + 800 } = route.params;
  const { finish, saving } = useFinishTrip();
  const [paused, setPaused] = useState(false);
  const colors = useColors();
  const [meters, update] = useState(remaining);
  React.useEffect(() => {
    if (paused || meters <= alarm.radius) return;
    const tick = setTimeout(
      () => update(value => Math.max(alarm.radius, value - 50)),
      3000,
    );
    return () => clearTimeout(tick);
  }, [alarm.radius, meters, paused]);
  const rider = React.useMemo(
    () => simulatedPoint(place, meters),
    [place, meters],
  );
  const PauseIcon = paused ? Play : Pause;
  return (
    <Page title={t('Trip preview')} back badge={<DemoBadge compact />}>
      <TripMap place={place} radius={alarm.radius} current={rider} simulated />
      <View className="grow justify-between gap-5 rounded-panel bg-surface p-5 mb-4">
        <View>
          <Text className="font-poppins-bold text-[22px] text-ink">
            {place.name}
          </Text>
          <Text className="font-poppins text-[15px] text-muted">
            {place.area}
          </Text>
        </View>
        <View>
          <Text className="font-poppins-bold text-[52px] leading-[64px] text-ink">
            {distance(meters)}
          </Text>
          <Text className="font-poppins-medium text-[16px] text-muted">
            {t(paused ? 'Preview paused' : 'Simulated distance')}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Bell color={colors.ink} size={21} />
          <Text className="shrink font-poppins-semi text-[16px] text-ink">
            {t('Alert within')} {distance(alarm.radius)}
          </Text>
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            className={control}
            onPress={() => setPaused(value => !value)}
          >
            <PauseIcon color={colors.ink} size={18} />
            <Text className="font-poppins-medium text-[14px] text-ink">
              {t(paused ? 'Resume' : 'Pause')}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            className={control}
            onPress={() =>
              finish({
                place,
                alarm: route.params.originalAlarm ?? alarm,
                status: 'Cancelled',
              })
            }
          >
            <Square color={colors.ink} size={18} />
            <Text className="font-poppins-medium text-[14px] text-ink">
              {t('End preview')}
            </Text>
          </Pressable>
        </View>
        {!paused && (
          <Button
            disabled={saving}
            title={t('Preview arrival')}
            icon={Bell}
            onPress={() => navigation.replace('Arrival', route.params)}
          />
        )}
      </View>
    </Page>
  );
}

const control =
  'min-h-12 grow basis-[130px] flex-row items-center justify-center gap-2 rounded-xl border border-ink px-2 active:opacity-70';

const Diagnostics: typeof import('./Diagnostics').Diagnostics | undefined =
  __DEV__ ? require('./Diagnostics').Diagnostics : undefined;

export function Arrival({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'Arrival'>) {
  const t = useText();
  const { place, alarm, originalAlarm = alarm, live = false } = route.params;
  const { finish, saving } = useFinishTrip();
  const next = Math.max(50, Math.floor(alarm.radius / 2));
  return (
    <Page
      title={t(live ? 'Within range' : 'Arrival preview')}
      back
      arrival
      badge={live ? undefined : <DemoBadge compact />}
    >
      <TripMap place={place} radius={alarm.radius} />
      <View className="items-center gap-1">
        <Text className="text-center font-poppins-bold text-[48px] leading-[58px] text-ink">
          {t('Para po!')}
        </Text>
        <Text className="text-center font-poppins-bold text-[26px] text-ink">
          {place.name}
        </Text>
        <Text className="text-center font-poppins-medium text-[16px] text-muted">
          {place.area}
        </Text>
        <Text className="text-center font-poppins-semi text-[16px] text-muted">
          {t('Within range')} · {distance(alarm.radius)}
        </Text>
      </View>
      <Button
        disabled={saving}
        title={t("I'm Here")}
        icon={CircleCheck}
        onPress={() =>
          finish({ place, alarm: originalAlarm, status: 'Completed' })
        }
      />
      {alarm.radius > 50 && (
        <>
          <Button
            disabled={saving}
            title={t('Remind Me Closer')}
            icon={Bell}
            secondary
            onPress={() => {
              if (live) {
                clearTrip();
                navigation.replace('Live', {
                  place,
                  originalAlarm,
                  alarm: { ...alarm, radius: next },
                });
              } else
                navigation.replace('Trip', {
                  place,
                  originalAlarm,
                  remaining: alarm.radius,
                  alarm: { ...alarm, radius: next },
                });
            }}
          />
          <Text className="text-center font-poppins-medium text-[14px] text-muted">
            {t('Next reminder at')} {distance(next)}
          </Text>
        </>
      )}
      {live && Diagnostics && (
        <Diagnostics
          metrics={route.params.diagnostics}
          radius={alarm.radius}
          arrived
        />
      )}
    </Page>
  );
}
