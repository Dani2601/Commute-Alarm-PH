import React from 'react';
import { Text, View } from 'react-native';
import { useDispatch } from 'react-redux';
import { Page, Toggle } from '../../components/ui';
import { usePreview, toggleDark, updateDefaults } from '../../store';
import { Preferences } from '../commute-alarm/Preferences';

export function Settings() {
  const dispatch = useDispatch(),
    dark = usePreview(s => s.dark),
    alarm = usePreview(s => s.defaults);
  return (
    <Page title="Settings">
      <View className="gap-3 rounded-panel bg-surface p-4">
        <Toggle
          title="Dark mode"
          value={dark}
          onChange={() => dispatch(toggleDark())}
        />
      </View>
      <Text className="font-poppins-semi text-[18px] text-ink">
        Defaults for new trips
      </Text>
      <Preferences alarm={alarm} onChange={a => dispatch(updateDefaults(a))} />
      <Text className="font-poppins text-[14px] text-muted">
        ParaPo UI preview · Sample trips, saved places and settings reset when
        you reload the app.
      </Text>
    </Page>
  );
}
