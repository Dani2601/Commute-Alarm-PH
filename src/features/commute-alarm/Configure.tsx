import React, { useState } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Pressable, Text, View } from 'react-native';
import { Bookmark, Play } from 'lucide-react-native';
import { useDispatch } from 'react-redux';
import { Page, Button } from '../../components/ui';
import { PreviewMap } from '../../components/PreviewMap';
import { Routes } from '../../navigation/types';
import { toggleSaved, usePreview } from '../../store';
import { useColors } from '../../theme';
import { Preferences } from './Preferences';

export function Configure({
  route: {
    params: { place, alarm: previous },
  },
  navigation,
}: NativeStackScreenProps<Routes, 'Configure'>) {
  const dispatch = useDispatch();
  const c = useColors();
  const defaults = usePreview(s => s.defaults);
  const [alarm, setAlarm] = useState(previous ?? defaults);
  const saved = usePreview(s => s.saved.some(p => p.name === place.name));
  return (
    <Page title="Commute alarm" back>
      <PreviewMap radius={alarm.radius} />
      <View className="flex-row items-center px-1">
        <View className="flex-1">
          <Text className="font-poppins-bold text-[22px] text-ink">
            {place.name}
          </Text>
          <Text className="font-poppins text-[15px] text-muted">
            {place.area}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: saved }}
          accessibilityLabel={saved ? 'Remove from saved' : 'Save place'}
          onPress={() => dispatch(toggleSaved(place))}
          className="h-11 w-11 items-center justify-center active:opacity-60"
        >
          <Bookmark
            size={25}
            color={saved ? c.accent : c.muted}
            fill={saved ? c.accent : 'none'}
          />
        </Pressable>
      </View>
      <Preferences alarm={alarm} onChange={setAlarm} />
      <View className="grow justify-end gap-5 pb-2">
        <Text className="text-center font-poppins text-[13px] text-muted">
          Preview only. No real alarm will sound.
        </Text>
        <Button
          title="Preview trip"
          icon={Play}
          onPress={() => navigation.navigate('Trip', { place, alarm })}
        />
      </View>
    </Page>
  );
}
