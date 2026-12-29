import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Bell, BellRing, Square, Pause, Play } from 'lucide-react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useDispatch } from 'react-redux';
import { Routes } from '../../navigation/types';
import { Page, Button } from '../../components/ui';
import { finish } from '../../store';
import { PreviewMap } from '../../components/PreviewMap';
import { dark, useColors } from '../../theme';
import { distance } from '../commute-alarm/Preferences';

export function Trip({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'Trip'>) {
  const { place, alarm, remaining = alarm.radius + 800 } = route.params;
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
            className={control}
            onPress={() => navigation.popToTop()}
          >
            <Square color={dark.ink} size={18} />
            <Text className="font-poppins-medium text-[14px] text-ink">
              End preview
            </Text>
          </Pressable>
        </View>
        {!paused && (
          <Button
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
  const { place, alarm } = route.params,
    c = useColors(),
    dispatch = useDispatch();
  return (
    <Page title="Arrival preview" back>
      <View className="items-center gap-3 rounded-panel bg-surface px-4 py-10">
        <BellRing color={c.accent} size={58} />
        <Text className="font-poppins-bold text-[26px] text-ink">Para po!</Text>
        <Text className="font-poppins-semi text-[18px] text-ink">
          {place.name}
        </Text>
        <Text className="font-poppins text-[15px] text-muted">
          Within {distance(alarm.radius)} of your stop
        </Text>
      </View>
      <Button
        title="I'm Here"
        onPress={() => {
          dispatch(finish(place));
          navigation.popToTop();
        }}
      />
      {alarm.radius > 50 && (
        <Button
          title="Remind Me Closer"
          secondary
          onPress={() =>
            navigation.replace('Trip', {
              remaining: alarm.radius,
              place,
              alarm: {
                ...alarm,
                radius: Math.max(50, Math.floor(alarm.radius / 2)),
              },
            })
          }
        />
      )}
    </Page>
  );
}
