import { useText } from '../../language';
import React from 'react';
import { Text, Pressable, View } from 'react-native';
import { AlarmClock } from 'lucide-react-native';
import { Page, Button, Places, BrandHeader } from '../../components/ui';
import { Readiness } from './Readiness';
import { Shortcuts, EditShortcuts } from '../../components/Shortcuts';
import { Jeepney } from '../../components/Jeepney';

import { usePreview } from '../../store';
import { useNav } from '../../navigation/types';

export function Home() {
  const t = useText();
  const filipino = usePreview(s => s.language === 'fil');
  const nav = useNav(),
    history = usePreview(s => s.history);
  return (
    <Page>
      <BrandHeader />
      <Jeepney filipino={filipino} />
      <Button
        icon={AlarmClock}
        title={t('Set commute alarm')}
        onPress={() => nav.navigate('Search')}
      />
      <Readiness />
      <View className="gap-2.5">
        <View className="flex-row items-center justify-between">
          <Text className="font-poppins-bold text-[18px] text-ink">
            {t('Quick destinations')}
          </Text>
          <EditShortcuts />
        </View>
        <Shortcuts />
      </View>
      <View className="gap-2.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="font-poppins-bold text-[18px] text-ink">
            {t('Recent trips')}
          </Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={10}
            onPress={() => nav.navigate('Main', { screen: 'Trip History' })}
          >
            <Text className="font-poppins-medium text-[14px] text-accent">
              {t('View all')}
            </Text>
          </Pressable>
        </View>
        <Places
          empty={t('Your trips will appear here.')}
          items={history.slice(0, 3).map(trip => trip.place)}
        />
      </View>
    </Page>
  );
}
