import React from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { ChevronRight, Info, Moon, ShieldCheck } from 'lucide-react-native';
import { useDispatch } from 'react-redux';
import {
  BrandHeader,
  Page,
  Toggle,
  heading,
  pageTitle,
} from '../../components/ui';
import { usePreview, toggleDark, updateDefaults } from '../../store';
import { useColors } from '../../theme';
import { Preferences } from '../commute-alarm/Preferences';

const topics = [
  {
    title: 'How ParaPo works',
    icon: Info,
    body: 'Choose a sample stop and radius. Preview a trip, then tap Preview arrival to try the alert. This demo does not track you, vibrate or sound an alarm.',
  },
  {
    title: 'Privacy',
    icon: ShieldCheck,
    body: 'This offline demo uses sample places. It does not access your location. Searches, saved places, trips and settings reset on reload.',
  },
];
export function Settings() {
  const dispatch = useDispatch(),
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
          onChange={() => dispatch(toggleDark())}
        />
      </View>
      <Text className={heading}>Alarm defaults</Text>
      <Preferences
        grouped
        alarm={alarm}
        onChange={a => dispatch(updateDefaults(a))}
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
        Demo settings reset when you reload.
      </Text>
    </Page>
  );
}
