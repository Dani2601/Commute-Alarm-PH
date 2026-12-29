import { useNav } from '../../navigation/types';
import { useText } from '../../language';
import React from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import {
  ChevronRight,
  Map,
  Info,
  Moon,
  ShieldCheck,
} from 'lucide-react-native';
import { useAppDispatch, usePreview } from '../../store';
import { Languages } from '../onboarding/Welcome';
import { saveLanguage, saveSettings } from '../../store/persistence';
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
    body: 'Live trips use GPS and notifications. Repeat sends one more alert after 30 seconds. Sound and vibration follow device settings. Force-stopping the app stops tracking.',
  },
  {
    title: 'Privacy',
    icon: ShieldCheck,
    body: 'Live trips use precise location in the background. We save the destination and alarm for recovery on this device. Your route and GPS readings are never saved.',
  },
];
export function Settings() {
  const nav = useNav();
  const t = useText();
  const language = usePreview(s => s.language);
  const dispatch = useAppDispatch(),
    c = useColors(),
    dark = usePreview(s => s.dark),
    alarm = usePreview(s => s.defaults);
  return (
    <Page>
      <BrandHeader />
      <Text className={pageTitle}>{t('Settings')}</Text>
      <Text className={heading}>{t('Language')}</Text>
      <Languages
        language={language ?? 'en'}
        choose={value => dispatch(saveLanguage(value))}
      />
      <Text className={heading}>{t('Appearance')}</Text>
      <View className="rounded-panel bg-surface px-4 py-1">
        <Toggle
          icon={Moon}
          title={t('Dark mode')}
          value={dark}
          onChange={value => dispatch(saveSettings({ dark: value }))}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => nav.navigate('OfflineMaps')}
        className="flex-row items-center gap-3 bg-surface rounded-panel p-4 active:opacity-60"
      >
        <Map color={c.accent} size={22} />
        <Text className="flex-1 font-poppins-semi text-ink text-[16px]">
          {t('Offline maps')}
        </Text>
        <ChevronRight color={c.muted} size={19} />
      </Pressable>
      <Text className={heading}>{t('Alarm defaults')}</Text>
      <Preferences
        grouped
        alarm={alarm}
        onChange={a => dispatch(saveSettings(a))}
      />
      <Text className={heading}>{t('About')}</Text>
      <View className="rounded-panel bg-surface px-4">
        {topics.map(({ title, icon: Icon, body }, index) => (
          <Pressable
            key={t(title)}
            accessibilityRole="button"
            onPress={() => Alert.alert(t(title), t(body))}
            className={
              'min-h-[50px] flex-row items-center gap-3 active:opacity-60 ' +
              (index ? 'border-t-hairline border-divider' : '')
            }
          >
            <Icon color={c.muted} size={21} />
            <Text className="flex-1 font-poppins-semi text-[15px] text-ink">
              {t(title)}
            </Text>
            <ChevronRight color={c.muted} size={18} />
          </Pressable>
        ))}
      </View>
      <Text className="text-center font-poppins text-[13px] text-muted">
        {t('Settings are saved on this device.')}
      </Text>
    </Page>
  );
}
