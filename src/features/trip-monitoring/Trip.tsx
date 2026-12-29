import React, { useState, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Bell, CircleCheck, Square, Pause, Play } from 'lucide-react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppDispatch, type TripRecord } from '../../store';
import { recordTrip } from '../../store/persistence';
import { Routes, useNav } from '../../navigation/types';
import { Page, Button, DemoBadge } from '../../components/ui';
import { PreviewMap } from '../../components/PreviewMap';
import { dark } from '../../theme';
import { distance } from '../commute-alarm/Preferences';

function useFinishTrip() {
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

export function Trip({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'Trip'>) {
  const { place, alarm, remaining = alarm.radius + 800 } = route.params;
  const { finish, saving } = useFinishTrip();
  const [paused, setPaused] = useState(false);
  const PauseIcon = paused ? Play : Pause;
  return (
    <Page title="Trip preview" back tripPreview>
      <PreviewMap radius={alarm.radius} remaining={remaining} />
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
            {distance(remaining)}
          </Text>
          <Text className="font-poppins-medium text-[16px] text-muted">
            {paused ? 'Preview paused' : 'Distance remaining'}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Bell color={dark.ink} size={21} />
          <Text className="shrink font-poppins-semi text-[16px] text-ink">
            Alert within {distance(alarm.radius)}
          </Text>
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            className={control}
            onPress={() => setPaused(value => !value)}
          >
            <PauseIcon color={dark.ink} size={18} />
            <Text className="font-poppins-medium text-[14px] text-ink">
              {paused ? 'Resume' : 'Pause'}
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
            <Square color={dark.ink} size={18} />
            <Text className="font-poppins-medium text-[14px] text-ink">
              End preview
            </Text>
          </Pressable>
        </View>
        {!paused && (
          <Button
            disabled={saving}
            title="Preview arrival"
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

export function Arrival({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'Arrival'>) {
  const { place, alarm, originalAlarm = alarm } = route.params;
  const { finish, saving } = useFinishTrip();
  const next = Math.max(50, Math.floor(alarm.radius / 2));
  return (
    <Page title="Arrival preview" back arrival badge={<DemoBadge compact />}>
      <PreviewMap radius={alarm.radius} arrival />
      <View className="items-center gap-1">
        <Text className="text-center font-poppins-bold text-[48px] leading-[58px] text-ink">
          Para po!
        </Text>
        <Text className="text-center font-poppins-bold text-[26px] text-ink">
          {place.name}
        </Text>
        <Text className="text-center font-poppins-medium text-[16px] text-muted">
          {place.area}
        </Text>
        <Text className="text-center font-poppins-semi text-[16px] text-muted">
          You’re within {distance(alarm.radius)} of your stop.
        </Text>
      </View>
      <Button
        disabled={saving}
        title="I'm Here"
        icon={CircleCheck}
        onPress={() =>
          finish({ place, alarm: originalAlarm, status: 'Completed' })
        }
      />
      {alarm.radius > 50 && (
        <>
          <Button
            disabled={saving}
            title="Remind Me Closer"
            icon={Bell}
            secondary
            onPress={() =>
              navigation.replace('Trip', {
                place,
                originalAlarm,
                remaining: alarm.radius,
                alarm: { ...alarm, radius: next },
              })
            }
          />
          <Text className="text-center font-poppins-medium text-[14px] text-muted">
            Next reminder at {distance(next)}
          </Text>
        </>
      )}
    </Page>
  );
}
