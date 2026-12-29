import { useText } from '../../language';
import React from 'react';
import { Platform, Text, View, Pressable } from 'react-native';
import { Vibrate, Repeat } from 'lucide-react-native';
import { Toggle } from '../../components/ui';
import { Alarm } from '../../store';

export const distance = (m: number) =>
  m >= 1000 ? m / 1000 + ' km' : m + ' m';
export function Preferences({
  alarm,
  onChange,
  grouped = false,
}: {
  alarm: Alarm;
  grouped?: boolean;
  onChange: (a: Partial<Alarm>) => void;
}) {
  const t = useText();
  return (
    <View className={grouped ? 'gap-3 rounded-panel bg-surface p-3' : 'gap-3'}>
      <Text className="font-poppins-bold text-[18px] text-ink">
        {t('Alarm radius')}
      </Text>
      <View className="flex-row flex-wrap gap-1.5">
        {[100, 300, 500, 1000, 2000].map(radius => {
          const selected = radius === alarm.radius;
          return (
            <Pressable
              key={radius}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange({ radius })}
              className={
                'min-h-11 grow items-center justify-center rounded-xl border px-1.5 ' +
                (selected
                  ? 'border-primary bg-primary'
                  : grouped
                  ? 'border-canvas bg-canvas'
                  : 'border-divider bg-surface')
              }
            >
              <Text
                className={
                  'font-poppins-semi text-[13px] ' +
                  (selected ? 'text-white' : 'text-ink')
                }
              >
                {distance(radius)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {!grouped && (
        <Text className="font-poppins text-[14px] text-muted">
          {t('Alert within')} {distance(alarm.radius)}
        </Text>
      )}
      <View
        className={
          grouped
            ? 'border-t-hairline border-divider'
            : 'rounded-panel border border-divider bg-surface px-4 py-1'
        }
      >
        <Toggle
          icon={Vibrate}
          title={t('Vibration')}
          value={alarm.vibration}
          onChange={vibration => onChange({ vibration })}
        />
        {Platform.OS === 'ios' && (
          <Text className="pb-2 font-poppins text-[13px] text-muted">
            {t('Applies while open. iOS controls background vibration.')}
          </Text>
        )}
        <View className="border-t-hairline border-divider" />
        <Toggle
          icon={Repeat}
          title={t('Repeat alarm')}
          value={alarm.repeat}
          onChange={repeat => onChange({ repeat })}
        />
        {alarm.repeat && (
          <Text className="pb-2 font-poppins text-[13px] text-muted">
            {t('One more alert after 30 seconds.')}
          </Text>
        )}
      </View>
    </View>
  );
}
