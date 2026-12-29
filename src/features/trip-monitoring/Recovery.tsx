import React from 'react';
import { Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Page, Button, heading } from '../../components/ui';
import { PreviewMap } from '../../components/PreviewMap';
import type { Routes } from '../../navigation/types';
import { useFinishTrip } from './useFinishTrip';
import { distance } from '../commute-alarm/Preferences';
import { useText } from '../../language';

export function Recovery({
  route,
  navigation,
}: NativeStackScreenProps<Routes, 'Recovery'>) {
  const { place, alarm, originalAlarm = alarm } = route.params;
  const { finish, saving } = useFinishTrip();
  const t = useText();
  return (
    <Page title={t('Resume trip?')} back live>
      <PreviewMap radius={alarm.radius} live />
      <View className="rounded-panel border border-divider p-4 gap-2">
        <Text className={heading}>{place.name}</Text>
        <Text className="font-poppins text-muted">{place.area}</Text>
        <Text className={heading}>
          {t('Alarm radius')} · {distance(alarm.radius)}
        </Text>
      </View>
      <Text className="font-poppins text-ink text-center text-[16px]">
        {t('Tracking stopped. Resume to get alerts.')}
      </Text>
      <Button
        title={t('Resume trip')}
        disabled={saving}
        onPress={() => navigation.replace('Live', route.params)}
      />
      <Button
        title={t('End trip')}
        secondary
        disabled={saving}
        onPress={() =>
          finish({ place, alarm: originalAlarm, status: 'Cancelled' })
        }
      />
    </Page>
  );
}
