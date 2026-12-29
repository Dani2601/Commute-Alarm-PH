import React from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { ChevronRight, Info, Moon, ShieldCheck } from 'lucide-react-native';
import { useAppDispatch, usePreview } from '../../store';
import { saveSettings } from '../../store/persistence';
import {
  BrandHeader,
  Page,
  Toggle,
  heading,
  pageTitle,
} from '../../components/ui';

import { useColors } from '../../theme';
import { Preferences } from '../commute-alarm/Preferences';

const topics = [
  {
    title: 'How ParaPo works',
    icon: Info,
    body: 'Choose a stop and radius. Start a live trip for a visual alert while ParaPo is open, or preview without GPS. There is no sound, vibration or background alert.',
  },
  {
    title: 'Privacy',
    icon: ShieldCheck,
    body: 'Live trips use precise location while the trip screen is open. Your route and GPS readings are never saved. Your saved places, settings and trips are stored on this device. Recent searches reset on reload.',
  },
];
export function Settings() {
  const dispatch = useAppDispatch(),
    c = useColors(),
    dark = usePreview(s => s.dark),
    alarm = usePreview(s => s.defaults);
  return (
    <Page>
      <BrandHeader />
      <Text className={pageTitle}>Settings</Text>
      <Text className={heading}>Appearance</Text>
      <View className="rounded-panel bg-surface px-4 py-1">
        <Toggle
          icon={Moon}
          title="Dark mode"
          value={dark}
          onChange={value => dispatch(saveSettings({ dark: value }))}
        />
      </View>
      <Text className={heading}>Alarm defaults</Text>
      <Preferences
        grouped
        alarm={alarm}
        onChange={a => dispatch(saveSettings(a))}
      />
      <Text className={heading}>About</Text>
      <View className="rounded-panel bg-surface px-4">
        {topics.map(({ title, icon: Icon, body }, index) => (
          <Pressable
            key={title}
            accessibilityRole="button"
            onPress={() => Alert.alert(title, body)}
            className={
              'min-h-[50px] flex-row items-center gap-3 active:opacity-60 ' +
              (index ? 'border-t-hairline border-divider' : '')
            }
          >
            <Icon color={c.muted} size={21} />
            <Text className="flex-1 font-poppins-semi text-[15px] text-ink">
              {title}
            </Text>
            <ChevronRight color={c.muted} size={18} />
          </Pressable>
        ))}
      </View>
      <Text className="text-center font-poppins text-[13px] text-muted">
        Settings are saved on this device.
      </Text>
    </Page>
  );
}
