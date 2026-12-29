import React, { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ChevronRight,
  MapPin,
  LucideIcon,
} from 'lucide-react-native';
import { blue, useColors, useThemeVariables } from '../theme';
import { Place } from '../store';
import { useNav } from '../navigation/types';

export const iconBox =
  'h-[42px] w-[42px] items-center justify-center rounded-[14px]';

export function Page({
  children,
  title,
  back = false,
}: {
  children: ReactNode;
  title?: string;
  back?: boolean;
}) {
  const c = useColors(),
    nav = useNav(),
    variables = useThemeVariables();
  return (
    <View className="flex-1" style={variables}>
      <SafeAreaView
        edges={
          back ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']
        }
        className="flex-1 bg-canvas"
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="w-full max-w-[650px] self-center gap-4 px-5 pt-2.5 pb-6"
        >
          {title && (
            <View className="flex-row items-center gap-3">
              {back && (
                <Pressable
                  accessibilityLabel="Go back"
                  accessibilityRole="button"
                  hitSlop={6}
                  className={iconBox + ' bg-surface'}
                  onPress={() => nav.goBack()}
                >
                  <ArrowLeft color={c.ink} />
                </Pressable>
              )}
              <Text className="flex-1 font-poppins-semi text-[24px] text-ink">
                {title}
              </Text>
            </View>
          )}
          {children}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

export function Button({
  title,
  onPress,
  icon: Icon,
  secondary = false,
}: {
  title: string;
  onPress: () => void;
  icon?: LucideIcon;
  secondary?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={
        'min-h-14 flex-row items-center justify-center gap-3 rounded-control px-3 active:opacity-75 ' +
        (secondary ? 'bg-tint' : 'bg-primary')
      }
    >
      {Icon && <Icon color={secondary ? c.accent : '#fff'} size={21} />}
      <Text
        className={
          'font-poppins-semi text-[16px] ' +
          (secondary ? 'text-accent' : 'text-white')
        }
      >
        {title}
      </Text>
    </Pressable>
  );
}

export function Places({
  items,
  empty = 'No destinations yet.',
}: {
  items: Place[];
  empty?: string;
}) {
  const c = useColors(),
    nav = useNav();
  return (
    <View className="rounded-panel bg-surface">
      {items.length === 0 && (
        <Text className="p-[18px] font-poppins text-[15px] text-muted">
          {empty}
        </Text>
      )}
      {items.map((p, i) => (
        <Pressable
          accessibilityRole="button"
          key={p.name + i}
          onPress={() => nav.navigate('Configure', p)}
          className={
            'min-h-[66px] flex-row items-center gap-3 px-4 py-[9px] active:opacity-60 ' +
            (i ? 'border-t-hairline border-divider' : '')
          }
        >
          <View className={iconBox + ' bg-tint'}>
            <MapPin size={21} color={c.accent} />
          </View>
          <View className="flex-1">
            <Text className="font-poppins-semi text-[15px] text-ink">
              {p.name}
            </Text>
            <Text className="font-poppins text-[13px] text-muted">
              {p.area}
            </Text>
          </View>
          <ChevronRight size={19} color={c.muted} />
        </Pressable>
      ))}
    </View>
  );
}

export function Toggle({
  title,
  value,
  onChange,
}: {
  title: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View className="min-h-[46px] flex-row items-center justify-between gap-2">
      <Text className="flex-1 font-poppins-medium text-[15px] text-ink">
        {title}
      </Text>
      <Switch
        accessibilityLabel={title}
        trackColor={{ true: blue }}
        value={value}
        onValueChange={onChange}
      />
    </View>
  );
}
