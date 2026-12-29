import { useText } from '../../language';
import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { MapPin, Clock, Target, Repeat, Check, X } from 'lucide-react-native';
import {
  BrandHeader,
  Page,
  heading,
  pageTitle,
  iconBox,
} from '../../components/ui';
import { useNav } from '../../navigation/types';
import { clearHistory } from '../../store/persistence';
import { TripRecord, usePreview, useAppDispatch } from '../../store';
import { useColors } from '../../theme';
import { distance } from '../commute-alarm/Preferences';

const filters = ['All', 'Completed', 'Cancelled'] as const;
function dayLabel(time: number) {
  const date = new Date(time).toDateString();
  const today = new Date();
  if (date === today.toDateString()) return 'Today';
  today.setDate(today.getDate() - 1);
  return date === today.toDateString() ? 'Yesterday' : date;
}

function TripCard({ trip }: { trip: TripRecord }) {
  const t = useText();
  const { place, alarm, status, endedAt } = trip;
  const nav = useNav(),
    c = useColors();
  const dark = usePreview(s => s.dark);
  const done = status === 'Completed',
    Status = done ? Check : X;
  return (
    <View className="rounded-panel bg-surface px-4 pt-3">
      <View className="flex-row gap-3">
        <View className={iconBox + ' bg-tint'}>
          <MapPin size={22} color={c.accent} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="font-poppins-bold text-[16px] text-ink">
            {place.name}
          </Text>
          <Text className="font-poppins text-[14px] text-muted">
            {place.area}
          </Text>
          <View className="my-2 flex-row flex-wrap items-center gap-3">
            <View className="flex-row items-center gap-1">
              <Clock size={16} color={c.muted} />
              <Text className="font-poppins-medium text-[13px] text-muted">
                {new Date(endedAt).toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true,
                })}
              </Text>
            </View>
            <View className="flex-row items-center gap-1 border-l border-divider pl-3">
              <Target size={16} color={c.muted} />
              <Text className="font-poppins-medium text-[13px] text-muted">
                {distance(alarm.radius)}
              </Text>
            </View>
          </View>
        </View>
      </View>
      <View className="flex-row flex-wrap items-center justify-around border-t-hairline border-divider">
        <View className="flex-row items-center gap-2">
          <View
            className={
              done
                ? 'rounded-full bg-green-200 p-1'
                : 'rounded-full bg-divider p-1'
            }
          >
            <Status
              size={13}
              strokeWidth={3}
              color={done ? '#166534' : c.muted}
            />
          </View>
          <Text
            className={
              'font-poppins-semi text-[14px] ' +
              (done
                ? dark
                  ? 'text-green-300'
                  : 'text-green-700'
                : 'text-muted')
            }
          >
            {t(status)}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Repeat trip to') + ' ' + place.name}
          className="min-h-11 flex-row items-center gap-2 active:opacity-60"
          onPress={() => nav.navigate('Configure', { place, alarm })}
        >
          <Repeat size={19} color={c.accent} />
          <Text className="font-poppins-semi text-[14px] text-accent">
            {t('Repeat trip')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export function History() {
  const t = useText();
  const dispatch = useAppDispatch();
  const history = usePreview(s => s.history);
  const [filter, setFilter] = useState<(typeof filters)[number]>('All');
  const trips = history.filter(
    trip => filter === 'All' || filter === trip.status,
  );
  return (
    <Page>
      <BrandHeader />
      <Text className={pageTitle}>{t('Trip History')}</Text>
      <View className="flex-row rounded-xl bg-surface">
        {filters.map(label => (
          <Pressable
            key={t(label)}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === label }}
            onPress={() => setFilter(label)}
            className={
              'min-h-11 flex-1 items-center justify-center rounded-xl ' +
              (filter === label ? 'bg-primary' : '')
            }
          >
            <Text
              className={
                'text-center font-poppins-semi text-[13px] ' +
                (filter === label ? 'text-white' : 'text-muted')
              }
            >
              {t(label)}
            </Text>
          </Pressable>
        ))}
      </View>
      {!trips.length && (
        <Text className="rounded-panel bg-surface p-4 text-center font-poppins text-muted">
          {history.length
            ? t('No ' + filter.toLowerCase() + ' trips yet.')
            : t('Your trips will appear here.')}
        </Text>
      )}
      {trips.map((trip, i) => {
        const day = dayLabel(trip.endedAt);
        return (
          <React.Fragment key={trip.endedAt + '-' + i}>
            {(!i || dayLabel(trips[i - 1].endedAt) !== day) && (
              <Text className={heading}>{t(day)}</Text>
            )}
            <TripCard trip={trip} />
          </React.Fragment>
        );
      })}
      {history.length > 0 && (
        <Pressable
          accessibilityRole="button"
          className="min-h-11 items-center justify-center active:opacity-60"
          onPress={() =>
            Alert.alert(
              t('Clear trip history?'),
              t(
                'This removes all completed and cancelled trips from this device.',
              ),
              [
                { text: t('Cancel'), style: 'cancel' },
                {
                  text: t('Clear history'),
                  style: 'destructive',
                  onPress: () => dispatch(clearHistory),
                },
              ],
            )
          }
        >
          <Text className="font-poppins-semi text-accent">
            {t('Clear trip history')}
          </Text>
        </Pressable>
      )}
    </Page>
  );
}
