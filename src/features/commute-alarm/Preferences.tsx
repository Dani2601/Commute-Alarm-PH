import React from 'react';
import { Text, View, Pressable } from 'react-native';
import { Toggle } from '../../components/ui';
import { Alarm } from '../../store';

export const distance = (m: number) =>
  m >= 1000 ? m / 1000 + ' km' : m + ' m';
export function Preferences({
  alarm,
  onChange,
}: {
  alarm: Alarm;
  onChange: (a: Alarm) => void;
}) {
  return (
    <View className="gap-3 rounded-panel bg-surface p-4">
      <Text className="font-poppins-semi text-[17px] text-ink">
        Alarm radius
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {[100, 300, 500, 1000, 2000].map(radius => {
          const selected = radius === alarm.radius;
          return (
            <Pressable
              key={radius}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange({ ...alarm, radius })}
              className={
                'min-h-11 justify-center rounded-xl px-3 ' +
                (selected ? 'bg-primary' : 'bg-tint')
              }
            >
              <Text
                className={
                  'font-poppins-medium text-[14px] ' +
                  (selected ? 'text-white' : 'text-accent')
                }
              >
                {distance(radius)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Toggle
        title="Vibration"
        value={alarm.vibration}
        onChange={vibration => onChange({ ...alarm, vibration })}
      />
      <Toggle
        title="Repeat alarm"
        value={alarm.repeat}
        onChange={repeat => onChange({ ...alarm, repeat })}
      />
    </View>
  );
}
