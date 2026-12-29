import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { BellRing, MapPin, Pause, Play } from 'lucide-react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useDispatch } from 'react-redux';
import { Routes } from '../../navigation/types';
import { Page, Button } from '../../components/ui';
import { finish } from '../../store';
import { useColors } from '../../theme';
import { distance } from '../commute-alarm/Preferences';

export function Trip({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'Trip'>) {
  const { place, alarm } = route.params,
    c = useColors();
  const [paused, setPaused] = useState(false);
  return (
    <Page title="Trip preview" back>
      <View className="items-center gap-3 rounded-panel bg-surface p-4">
        <MapPin color={c.accent} size={42} />
        <Text className="font-poppins-semi text-[20px] text-ink">
          {place.name}
        </Text>
        <Text className="font-poppins text-[15px] text-muted">
          {paused ? 'Preview paused' : 'Sample distance remaining'}
        </Text>
        <Text className="font-poppins-bold text-[36px] text-accent">
          {distance(route.params.remaining ?? alarm.radius + 800)}
        </Text>
        <Text className="font-poppins text-[15px] text-ink">
          Alert within {distance(alarm.radius)}
        </Text>
      </View>
      <Button
        secondary
        icon={paused ? Play : Pause}
        title={paused ? 'Resume' : 'Pause'}
        onPress={() => setPaused(!paused)}
      />
      {!paused && (
        <Button
          title="Preview arrival"
          icon={BellRing}
          onPress={() => navigation.replace('Arrival', route.params)}
        />
      )}
      <Button
        secondary
        title="End preview"
        onPress={() => navigation.popToTop()}
      />
    </Page>
  );
}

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
