import { useText } from '../../language';
import React, { useState } from 'react';
import {
  Platform,
  Text,
  View,
  Pressable,
  TextInput,
  Alert,
} from 'react-native';
import { playSample } from '../../location/device';
import { useColors } from '../../theme';
import { Vibrate, Repeat, Music, CirclePlay } from 'lucide-react-native';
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
  const t = useText(),
    c = useColors();
  const [draft, setDraft] = useState<string>();
  const sound = alarm.sound ?? 'default';
  const sounds = { default: 'System default', chime: 'Chime', pulse: 'Pulse' };
  const custom = ![100, 300, 500, 1000, 2000].includes(alarm.radius);
  const valid =
    draft === undefined ||
    (/^\d+$/.test(draft) && Number(draft) >= 50 && Number(draft) <= 2000);
  return (
    <View className={grouped ? 'gap-3 rounded-panel bg-surface p-3' : 'gap-3'}>
      <Text className="font-poppins-bold text-[18px] text-ink">
        {t('Alarm radius')}
      </Text>
      <View className="flex-row flex-wrap gap-1.5">
        {[100, 300, 500, 1000, 2000].map(radius => {
          const selected = draft === undefined && radius === alarm.radius;
          return (
            <Pressable
              key={radius}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                setDraft(undefined);
                onChange({ radius });
              }}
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
      <View
        className={`flex-row items-center gap-3 min-h-12 rounded-xl border bg-surface px-4 ${
          custom || draft !== undefined ? 'border-primary' : 'border-divider'
        }`}
      >
        <Text className="font-poppins-semi text-accent">{t('Custom')}</Text>
        <TextInput
          accessibilityLabel={t('Custom radius in meters')}
          className="flex-1 min-h-12 font-poppins-medium text-ink"
          keyboardType="number-pad"
          placeholder="50–2000"
          placeholderTextColor={c.muted}
          value={draft ?? (custom ? String(alarm.radius) : '')}
          onChangeText={value => {
            if (!value) {
              setDraft('');
              return;
            }
            setDraft(value);
            const radius = Number(value);
            if (/^\d+$/.test(value) && radius >= 50 && radius <= 2000)
              onChange({ radius });
          }}
          onBlur={() => setDraft(undefined)}
        />
        <Text className="font-poppins text-muted">m</Text>
      </View>
      {!valid && (
        <Text
          accessibilityLiveRegion="polite"
          className="font-poppins text-muted"
        >
          {t('Enter 50 to 2000 meters. The previous radius still applies.')}
        </Text>
      )}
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
        <View className="flex-row items-center border-b border-divider">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Alarm sound')}
            className="flex-1 flex-row items-center gap-2 min-h-14"
            onPress={() =>
              Alert.alert(
                t('Alarm sound'),
                undefined,
                [
                  ...(['default', 'chime', 'pulse'] as const).map(value => ({
                    text: t(sounds[value]),
                    onPress: () => onChange({ sound: value }),
                  })),
                  ...(Platform.OS === 'ios'
                    ? [{ text: t('Cancel'), style: 'cancel' as const }]
                    : []),
                ],
                { cancelable: true },
              )
            }
          >
            <Music size={20} color={c.ink} />
            <Text className="flex-1 font-poppins-medium text-ink">
              {t('Alarm sound')}
            </Text>
            <Text className="font-poppins text-muted">{t(sounds[sound])}</Text>
          </Pressable>
          <Pressable
            accessibilityLabel={t('Preview sound')}
            accessibilityRole="button"
            className="h-11 w-11 items-center justify-center"
            onPress={() => playSample(sound)}
          >
            <CirclePlay size={23} color={c.accent} />
          </Pressable>
        </View>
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
