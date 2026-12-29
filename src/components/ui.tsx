import { useText } from '../language';
import React, { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  WifiOff,
  ChevronRight,
  MapPin,
  LucideIcon,
} from 'lucide-react-native';
import {
  blue,
  dark,
  darkVariables,
  useColors,
  useThemeVariables,
} from '../theme';
import { Place } from '../store';
import { useNav } from '../navigation/types';

export const iconBox =
  'h-[42px] w-[42px] items-center justify-center rounded-[14px]';

export function DemoBadge({ compact = false }: { compact?: boolean }) {
  const t = useText();
  const c = useColors();
  return (
    <View className="flex-row items-center gap-1.5 rounded-[20px] border border-divider bg-surface px-3 py-[7px]">
      <WifiOff size={15} color={c.muted} />
      <Text className="font-poppins-medium text-[12px] text-muted">
        {t(compact ? 'Demo' : 'Offline')}
      </Text>
    </View>
  );
}
export function BrandHeader() {
  const c = useColors();
  return (
    <View className="flex-row items-center justify-between gap-2">
      <View className="flex-row items-center gap-[5px]">
        <MapPin size={29} color={c.accent} strokeWidth={2.7} />
        <Text className="font-poppins-bold text-[26px] text-ink">
          Para
          <Text className="font-poppins-bold text-[26px] text-accent">Po</Text>
        </Text>
      </View>
      <DemoBadge />
    </View>
  );
}
export const heading = 'font-poppins-bold text-[19px] text-ink';
export const pageTitle = 'font-poppins-bold text-[28px] text-ink';

export function Page({
  children,
  title,
  back = false,
  tripPreview = false,
  badge,
  arrival = false,
  live = false,
}: {
  children: ReactNode;
  title?: string;
  back?: boolean;
  tripPreview?: boolean;
  badge?: ReactNode;
  arrival?: boolean;
  live?: boolean;
}) {
  const t = useText();
  const c = useColors(),
    nav = useNav(),
    variables = useThemeVariables();
  return (
    <View className="flex-1" style={tripPreview ? darkVariables : variables}>
      <SafeAreaView
        edges={
          back ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']
        }
        className={arrival || live ? 'flex-1 bg-surface' : 'flex-1 bg-canvas'}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="grow w-full max-w-[650px] self-center gap-[14px] px-4 pt-2 pb-4"
        >
          {title && (
            <View className="flex-row items-center gap-3">
              {back && (
                <Pressable
                  accessibilityLabel={t('Go back')}
                  accessibilityRole="button"
                  hitSlop={6}
                  className="min-h-11 w-8 justify-center"
                  onPress={() => nav.goBack()}
                >
                  <ArrowLeft color={tripPreview ? dark.ink : c.ink} />
                </Pressable>
              )}
              <Text className="flex-1 font-poppins-bold text-[22px] text-ink">
                {title}
              </Text>
              {badge}
              {tripPreview && (
                <Text className="rounded-full bg-tint px-3 py-1 font-poppins-medium text-[13px] text-ink">
                  {t('Demo')}
                </Text>
              )}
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
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  icon?: LucideIcon;
  secondary?: boolean;
  disabled?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className={
        'min-h-14 flex-row items-center justify-center gap-3 rounded-control px-3 active:opacity-75 ' +
        (secondary ? 'border-2 border-accent bg-surface' : 'bg-primary')
      }
    >
      {Icon && <Icon color={secondary ? c.ink : '#fff'} size={21} />}
      <Text
        className={
          'shrink text-center font-poppins-semi text-[16px] ' +
          (secondary ? 'text-ink' : 'text-white')
        }
      >
        {title}
      </Text>
    </Pressable>
  );
}

export function Places({
  items,
  icon: Icon = MapPin,
  onSelect,
  renderAction,
  empty = 'No destinations yet.',
}: {
  items: Place[];
  icon?: LucideIcon;
  onSelect?: (place: Place) => void;
  renderAction?: (place: Place) => ReactNode;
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
        <View
          key={p.name + i}
          className={
            'min-h-[66px] flex-row items-center px-4 ' +
            (i ? 'border-t-hairline border-divider' : '')
          }
        >
          <Pressable
            accessibilityRole="button"
            className="flex-1 flex-row items-center gap-3 py-[9px] active:opacity-60"
            onPress={() =>
              onSelect ? onSelect(p) : nav.navigate('Configure', { place: p })
            }
          >
            <View className={iconBox + ' bg-tint'}>
              <Icon size={21} color={c.accent} />
            </View>
            <View className="flex-1">
              <Text className="font-poppins-semi text-[15px] text-ink">
                {p.name}
              </Text>
              <Text className="font-poppins text-[13px] text-muted">
                {p.area}
              </Text>
            </View>
            {!renderAction && <ChevronRight size={19} color={c.muted} />}
          </Pressable>
          {renderAction?.(p)}
        </View>
      ))}
    </View>
  );
}

export function Toggle({
  title,
  value,
  onChange,
  icon: Icon,
}: {
  title: string;
  value: boolean;
  onChange: (v: boolean) => void;
  icon?: LucideIcon;
}) {
  const c = useColors();
  return (
    <View className="min-h-[46px] flex-row items-center justify-between gap-2">
      {Icon && <Icon color={c.ink} size={20} />}
      <Text className="flex-1 font-poppins-medium text-[15px] text-ink">
        {title}
      </Text>
      <Switch
        accessibilityLabel={title}
        trackColor={{ true: blue }}
        thumbColor="#FFFFFF"
        value={value}
        onValueChange={onChange}
      />
    </View>
  );
}
