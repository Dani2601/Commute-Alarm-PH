import React, { useState } from 'react';
import { Text, View, Pressable } from 'react-native';
import { useText } from '../../language';
import { Button, heading } from '../../components/ui';
import type { Place } from '../../store';
import { TripMap } from '../../maps/TripMap';

export function Picker({
  places,
  select,
  close,
}: {
  places: Place[];
  select: (place: Place) => void;
  close: () => void;
}) {
  const t = useText();
  const [choice, pick] = useState(places[0]);
  return (
    <>
      <TripMap place={choice} places={places} pick={pick} />
      <View className="gap-1 rounded-panel bg-surface p-4">
        <Text className={heading}>{choice.name}</Text>
        <Text className="font-poppins text-muted">{choice.area}</Text>
      </View>
      <Button title={t('Use destination')} onPress={() => select(choice)} />
      <Button title={t('Back to list')} secondary onPress={close} />
      <Text className={heading}>{t('Choose a stop')}</Text>
      <View className="flex-row flex-wrap gap-2">
        {places.map(place => (
          <Pressable
            key={place.id}
            accessibilityRole="button"
            accessibilityState={{ selected: choice.id === place.id }}
            onPress={() => pick(place)}
            className="min-h-11 justify-center rounded-xl bg-surface px-3"
          >
            <Text className="font-poppins-medium text-accent">
              {place.name}
            </Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}
