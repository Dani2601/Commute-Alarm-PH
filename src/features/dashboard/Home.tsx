import React from 'react';
import { Text, Pressable, View } from 'react-native';
import {
  AlarmClock,
  BriefcaseBusiness,
  GraduationCap,
  House,
  MapPin,
  WifiOff,
} from 'lucide-react-native';
import { Page, Button, Places, iconBox } from '../../components/ui';
import { Jeepney } from '../../components/Jeepney';
import { blue, useColors } from '../../theme';
import { places, usePreview } from '../../store';
import { useNav } from '../../navigation/types';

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
export function Home() {
  const c = useColors(),
    nav = useNav(),
    history = usePreview(s => s.history);
  return (
    <Page>
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-[5px]">
          <MapPin size={29} color={c.accent} strokeWidth={2.7} />
          <Text className="font-poppins-bold text-[26px] text-ink">
            Para
            <Text className="font-poppins-bold text-[26px] text-accent">
              Po
            </Text>
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5 rounded-[20px] bg-surface px-3 py-[7px]">
          <WifiOff size={15} color={c.muted} />
          <Text className="font-poppins-medium text-[12px] text-muted">
            Offline demo
          </Text>
        </View>
      </View>
      <View className="min-h-44 aspect-[2.06] overflow-hidden rounded-[20px] bg-skyPanel">
        <View className="absolute inset-0">
          <Jeepney />
        </View>
        <View className="px-[18px] pt-[18px] pb-[98px]">
          <Text className="font-poppins-bold text-[24px] text-skyTitle">
            Saan ang biyahe?
          </Text>
          <Text className="font-poppins text-[14px] text-skySubtitle">
            Never miss your stop.
          </Text>
        </View>
      </View>
      <Button
        icon={AlarmClock}
        title="Set Commute Alarm"
        onPress={() => nav.navigate('Search')}
      />
      <View className="gap-2.5">
        <Text className="font-poppins-semi text-[18px] text-ink">
          Quick destinations
        </Text>
        <View className="flex-row items-center gap-3">
          {shortcuts.map(({ title, icon: Icon, color, bg, place }) => (
            <Pressable
              key={title}
              accessibilityRole="button"
              accessibilityLabel={title + ', ' + place.name}
              onPress={() => nav.navigate('Configure', place)}
              className="flex-1 items-center gap-2 rounded-control bg-surface py-3 active:opacity-70"
            >
              <View className={iconBox + ' ' + bg}>
                <Icon size={22} color={color} />
              </View>
              <Text className="font-poppins-medium text-[14px] text-ink">
                {title}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View className="gap-2.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="font-poppins-semi text-[18px] text-ink">
            Recent trips
          </Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={10}
            onPress={() => nav.navigate('Main', { screen: 'Trip History' })}
          >
            <Text className="font-poppins-medium text-[14px] text-accent">
              View all
            </Text>
          </Pressable>
        </View>
        <Places items={history.slice(0, 3)} />
      </View>
    </Page>
  );
}
