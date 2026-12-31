import { useText } from '../language';
import React from 'react';
import { Platform, Alert, Text, Pressable, View } from 'react-native';
import { BriefcaseBusiness, GraduationCap, House } from 'lucide-react-native';
import { iconBox } from './ui';

import { blue } from '../theme';
import { placeIcons } from './placeIcons';
import { places, usePreview } from '../store';
import { useNav } from '../navigation/types';

const shortcuts = [
  {
    title: 'Home',
    icon: House,
    color: blue,
    bg: 'bg-[#EAF1FF]',
    place: places[4],
  },
  {
    title: 'Work',
    icon: BriefcaseBusiness,
    color: '#008661',
    bg: 'bg-[#DEF8EE]',
    place: places[5],
  },
  {
    title: 'School',
    icon: GraduationCap,
    color: '#AE6100',
    bg: 'bg-[#FFF2D6]',
    place: places[2],
  },
] as const;
function useShortcuts() {
  const saved = usePreview(s => s.saved);
  return shortcuts.map(item => {
    const assigned = saved.find(p => p.shortcut === item.title);
    return {
      ...item,
      place: assigned ?? item.place,
      custom: !!assigned,
      icon: assigned?.icon ? placeIcons[assigned.icon] : item.icon,
    };
  });
}
export function EditShortcuts() {
  const t = useText(),
    nav = useNav(),
    items = useShortcuts();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('Edit shortcuts')}
      className="min-h-11 justify-center px-2"
      onPress={() =>
        Alert.alert(
          t('Edit shortcuts'),
          undefined,
          [
            ...items.map(({ title, place }) => ({
              text: t(title),
              onPress: () => nav.navigate('EditPlace', { place, slot: title }),
            })),
            ...(Platform.OS === 'ios'
              ? [{ text: t('Cancel'), style: 'cancel' as const }]
              : []),
          ],
          { cancelable: true },
        )
      }
    >
      <Text className="font-poppins-semi text-accent">{t('Edit')}</Text>
    </Pressable>
  );
}
export function Shortcuts() {
  const t = useText();
  const nav = useNav();
  return (
    <View className="flex-row items-center gap-2">
      {useShortcuts().map(({ title, icon: Icon, color, bg, place, custom }) => (
        <Pressable
          key={t(title)}
          accessibilityRole="button"
          accessibilityLabel={t(title) + ', ' + place.name}
          onPress={() => nav.navigate('Configure', { place })}
          className="flex-1 items-center gap-0.5 rounded-control bg-surface py-2.5 active:opacity-70"
        >
          <View className={iconBox + ' ' + bg}>
            <Icon size={22} color={color} />
          </View>
          <Text className="font-poppins-semi text-[15px] text-ink">
            {t(title)}
          </Text>
          <Text className="font-poppins text-center text-[12px] text-muted">
            {title === 'Work' && place.id === places[5].id && !custom
              ? 'BGC'
              : place.name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
