import React, { useState } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Bookmark, Play, Navigation, MapPin } from 'lucide-react-native';
import { useAppDispatch, usePreview } from '../../store';
import { setBookmark } from '../../store/persistence';
import { Page, Button } from '../../components/ui';
import { PreviewMap } from '../../components/PreviewMap';
import { Routes } from '../../navigation/types';

import { useColors } from '../../theme';
import { Preferences } from './Preferences';

export function Configure({
  route: {
    params: { place, alarm: previous },
  },
  navigation,
}: NativeStackScreenProps<Routes, 'Configure'>) {
  const [explain, setExplain] = useState(false);
  const dispatch = useAppDispatch();
  const c = useColors();
  const defaults = usePreview(s => s.defaults);
  const [alarm, setAlarm] = useState(previous ?? defaults);
  const saved = usePreview(s => s.saved.some(p => p.id === place.id));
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
          onPress={() => dispatch(setBookmark(place, !saved))}
          className="h-11 w-11 items-center justify-center active:opacity-60"
        >
          <Bookmark
            size={25}
            color={saved ? c.accent : c.muted}
            fill={saved ? c.accent : 'none'}
          />
        </Pressable>
      </View>
      <Preferences
        alarm={alarm}
        onChange={patch => setAlarm(current => ({ ...current, ...patch }))}
      />
      <View className="grow justify-end gap-3 pb-2">
        <Text className="text-center font-poppins text-[13px] text-muted">
          Keep ParaPo open. No sound or background alerts.
        </Text>
        <Button
          title="Start live trip"
          icon={Navigation}
          onPress={() => setExplain(true)}
        />
        <Button
          secondary
          title="Preview trip"
          icon={Play}
          onPress={() => navigation.navigate('Trip', { place, alarm })}
        />
      </View>
      {explain && (
        <Modal
          transparent
          animationType="fade"
          visible
          onRequestClose={() => setExplain(false)}
        >
          <ScrollView
            className="flex-1 bg-black/50"
            contentContainerClassName="grow items-center justify-center px-6 py-8"
          >
            <View className="w-full max-w-[400px] gap-3 rounded-panel bg-surface p-5">
              <View className="items-center">
                <MapPin size={46} color={c.accent} />
              </View>
              <Text
                accessibilityRole="header"
                className="text-center font-poppins-bold text-[23px] text-ink"
              >
                Use your location?
              </Text>
              <Text className="text-center font-poppins text-[15px] text-muted">
                ParaPo uses precise location to measure the distance to your
                stop while this screen is open. Your route is not saved.
              </Text>
              <Button
                title="Continue"
                onPress={() => {
                  setExplain(false);
                  navigation.navigate('Live', { place, alarm });
                }}
              />
              <Button
                title="Cancel"
                secondary
                onPress={() => setExplain(false)}
              />
            </View>
          </ScrollView>
        </Modal>
      )}
    </Page>
  );
}
