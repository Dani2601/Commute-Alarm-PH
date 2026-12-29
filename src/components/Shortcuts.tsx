import { useText } from '../language';
import React from 'react';
import { Text, Pressable, View } from 'react-native';
import { BriefcaseBusiness, GraduationCap, House } from 'lucide-react-native';
import { iconBox } from './ui';

import { blue } from '../theme';
import { places } from '../store';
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
];
export function Shortcuts() {
  const t = useText();
  const nav = useNav();
  return (
    <View className="flex-row items-center gap-2">
      {shortcuts.map(({ title, icon: Icon, color, bg, place }) => (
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
            {title === 'Work' ? 'BGC' : place.name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
