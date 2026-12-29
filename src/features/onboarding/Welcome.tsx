import React, { useState } from 'react';
import { Pressable, Text, View, StatusBar } from 'react-native';
import { Bell, MapPin, Navigation, BatteryCharging } from 'lucide-react-native';
import { useColors } from '../../theme';
import { useAppDispatch, usePreview } from '../../store';
import { saveLanguage } from '../../store/persistence';
import { translate } from '../../language';
import { Page, Button, heading } from '../../components/ui';
import { Jeepney } from '../../components/Jeepney';

export function Languages({
  language,
  choose,
}: {
  language: 'en' | 'fil';
  choose: (value: 'en' | 'fil') => void;
}) {
  return (
    <View className="flex-row rounded-xl bg-surface border border-divider p-1">
      {(['en', 'fil'] as const).map(code => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: language === code }}
          key={code}
          onPress={() => choose(code)}
          className={
            'flex-1 min-h-11 rounded-lg items-center justify-center ' +
            (language === code ? 'bg-tint' : '')
          }
        >
          <Text className="font-poppins-semi text-ink">
            {code === 'en' ? 'English' : 'Filipino'}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Education({
  permissions = false,
  filipino,
}: {
  permissions?: boolean;
  filipino: boolean;
}) {
  const c = useColors();
  const t = translate(filipino);
  const rows = permissions
    ? [
        {
          icon: MapPin,
          title: 'Precise location',
          body: 'Live trips use GPS even when the screen is locked. Your route stays private.',
        },
        {
          icon: Bell,
          title: 'Notifications',
          body: 'Allow alerts for your stop. Sound and vibration depend on device settings.',
        },
        {
          icon: BatteryCharging,
          title: 'Battery saver',
          body: 'Power restrictions can delay alerts. Pause or end the trip to stop tracking.',
        },
      ]
    : [
        {
          icon: MapPin,
          title: 'Choose your stop',
          body: 'Pick a destination and an alert radius.',
        },
        {
          icon: Navigation,
          title: 'Works offline with GPS',
          body: 'Measure distance without mobile data.',
        },
        {
          icon: Bell,
          title: 'Get timely alerts',
          body: 'Allow notifications to get an alert near your stop.',
        },
      ];
  return (
    <View className="rounded-panel bg-surface gap-4 p-3">
      {rows.map(({ icon: Icon, title, body }) => (
        <View key={title} className="flex-row gap-3 items-center">
          <View className="p-2 rounded-xl bg-tint">
            <Icon color={c.accent} size={24} />
          </View>
          <View className="flex-1">
            <Text className="font-poppins-bold text-ink text-[16px]">
              {t(title)}
            </Text>
            <Text className="font-poppins text-muted">{t(body)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}
export function Welcome() {
  const dark = usePreview(s => s.dark);
  const [language, setLanguage] = useState<'en' | 'fil'>('en');
  const dispatch = useAppDispatch();
  const t = translate(language === 'fil');
  return (
    <Page>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <Text className={heading}>ParaPo</Text>
      <Jeepney filipino={language === 'fil'} />
      <Education filipino={language === 'fil'} />
      <Languages language={language} choose={setLanguage} />
      <Button
        title={t('Get started')}
        onPress={() => dispatch(saveLanguage(language))}
      />
    </Page>
  );
}
