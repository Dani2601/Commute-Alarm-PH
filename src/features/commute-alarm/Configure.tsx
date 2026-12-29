import React, { useState } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, View } from 'react-native';
import { Bookmark, BookmarkCheck, Play } from 'lucide-react-native';
import { useDispatch } from 'react-redux';
import { Page, Button } from '../../components/ui';
import { Routes } from '../../navigation/types';
import { toggleSaved, usePreview } from '../../store';
import { Preferences } from './Preferences';

export function Configure({
  route: { params: place },
  navigation,
}: NativeStackScreenProps<Routes, 'Configure'>) {
  const dispatch = useDispatch();
  const [alarm, setAlarm] = useState(usePreview(s => s.defaults));
  const saved = usePreview(s => s.saved.some(p => p.name === place.name));
  return (
    <Page title="Commute alarm" back>
      <View className="items-center gap-3">
        <Text className="font-poppins-semi text-[22px] text-ink">
          {place.name}
        </Text>
        <Text className="font-poppins text-[15px] text-muted">
          {place.area}
        </Text>
      </View>
      <Button
        secondary
        icon={saved ? BookmarkCheck : Bookmark}
        title={saved ? 'Remove from saved' : 'Save place'}
        onPress={() => dispatch(toggleSaved(place))}
      />
      <Preferences alarm={alarm} onChange={setAlarm} />
      <Text className="font-poppins text-[14px] text-muted">
        Preview only. No GPS tracking, sound or vibration will start.
      </Text>
      <Button
        title="Preview trip"
        icon={Play}
        onPress={() => navigation.navigate('Trip', { place, alarm })}
      />
    </Page>
  );
}
