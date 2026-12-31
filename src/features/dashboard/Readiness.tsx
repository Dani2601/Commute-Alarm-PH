import React, { useState, useCallback } from 'react';
import { View, Text, Pressable, AppState, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Battery, Bell, ChevronRight, MapPin } from 'lucide-react-native';
import { useText } from '../../language';
import { useColors } from '../../theme';
import {
  deviceSettings,
  readDevice,
  type Readiness as Status,
} from '../../location/device';

export function Readiness() {
  const t = useText(),
    c = useColors();
  const [status, set] = useState<Status>();
  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function refresh() {
        if (AppState.currentState === 'background') return;
        const result = await readDevice().catch(() => undefined);
        if (active) set(result);
      }
      refresh();
      const sub = AppState.addEventListener('change', refresh);
      const timer = setInterval(refresh, 30000);
      return () => {
        active = false;
        sub.remove();
        clearInterval(timer);
      };
    }, []),
  );
  const gps = status?.gps && status.precise;
  const battery =
    status && status.battery >= 0 && status.battery <= 100
      ? status.battery + '%'
      : '—';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('Trip readiness')}
      onPress={() =>
        Alert.alert(
          t('Trip readiness'),
          t(
            'Enable location services, precise location and notifications for live alerts. Start a live trip to request access.',
          ),
          [
            { text: t('Cancel'), style: 'cancel' },
            {
              text: t('Open settings'),
              onPress: () =>
                deviceSettings(status?.gps === false).catch(() =>
                  Alert.alert(t('Open device settings')),
                ),
            },
          ],
        )
      }
      className="rounded-panel bg-surface p-4 gap-2 active:opacity-70"
    >
      <View className="flex-row items-center justify-between">
        <Text className="font-poppins-bold text-ink text-[16px]">
          {t('Trip readiness')}
        </Text>
        <ChevronRight color={c.ink} size={19} />
      </View>
      {status ? (
        <>
          <View className="flex-row items-center gap-2">
            <MapPin size={19} color={gps ? '#16A34A' : '#D97706'} />
            <Text className="flex-1 font-poppins-medium text-ink">
              {t(
                !status.gps
                  ? 'GPS off'
                  : !gps
                  ? 'Precise location needed'
                  : 'GPS enabled',
              )}
            </Text>
            <Battery size={21} color={c.accent} />
            <Text className="font-poppins-medium text-ink">{battery}</Text>
          </View>
          <View className="flex-row items-center gap-2 border-t border-divider pt-2">
            <Bell
              size={18}
              color={status.notifications ? c.accent : '#D97706'}
            />
            <Text className="flex-1 font-poppins text-ink">
              {t(
                status.notifications ? 'Notifications on' : 'Notifications off',
              )}
            </Text>
            <Text className="font-poppins text-xs text-muted">
              {t(status.running ? 'Live trip' : 'No active trip')}
            </Text>
          </View>
        </>
      ) : (
        <Text className="font-poppins text-muted">
          {t('Device status unavailable')}
        </Text>
      )}
    </Pressable>
  );
}
