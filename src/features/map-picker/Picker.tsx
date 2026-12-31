import React, { useState } from 'react';
import { Text, View, Pressable, TextInput } from 'react-native';
import { useText } from '../../language';
import { Button, heading } from '../../components/ui';
import { setBookmark } from '../../store/persistence';
import { customStop } from '../../maps/geometry';
import { useAppDispatch, usePreview, type Place } from '../../store';
import { MapSearch } from './MapSearch';
import { Locate } from './Locate';
import type { Point } from '../../location/distance';
import { TripMap } from '../../maps/TripMap';

export function Picker({
  editing = false,
  places,
  select,
  close,
}: {
  editing?: boolean;
  places: Place[];
  select: (place: Place) => void;
  close: () => void;
}) {
  const t = useText();
  const [position, show] = useState<Point>();
  const [choice, pick] = useState<Place>();
  const [name, rename] = useState('');
  const [saving, setSaving] = useState(false);
  const dispatch = useAppDispatch();
  const saved = usePreview(s => s.saved);
  const custom = choice && choice.id.startsWith('pin:');
  const destination = custom
    ? customStop(choice, name.trim() || t('My stop'))
    : choice;
  const bookmarked = saved.some(p => p.id === destination?.id);
  function choose(place: Place) {
    pick(place);
    rename(place.name);
  }
  return (
    <>
      <View>
        <TripMap
          position={position}
          place={choice}
          places={places}
          pick={choose}
          drop={point => choose(customStop(point, t('My stop')))}
        />
        <Locate show={show} />
        <MapSearch places={places} choose={choose} />
      </View>
      {!destination && (
        <Text className="font-poppins text-muted">
          {t('Tap the map to drop a pin.')}
        </Text>
      )}
      {destination && (
        <>
          <View className="gap-1 rounded-panel bg-surface p-4">
            {custom && !editing ? (
              <TextInput
                className="font-poppins-semi text-ink text-lg min-h-12 border-b border-divider"
                accessibilityLabel={t('Stop name')}
                selectTextOnFocus
                maxLength={60}
                value={name}
                onChangeText={rename}
              />
            ) : (
              <Text className={heading}>{destination.name}</Text>
            )}
            <Text className="font-poppins text-muted">{destination.area}</Text>
            <View className="flex-row flex-wrap gap-2 mt-2">
              <View className="grow basis-[142px]">
                <Button
                  title={t('Use destination')}
                  disabled={saving}
                  onPress={() => select(destination)}
                />
              </View>
              {!editing && (
                <View className="grow basis-[110px]">
                  <Button
                    title={t(bookmarked ? 'Saved' : 'Save place')}
                    disabled={saving || bookmarked}
                    secondary
                    onPress={async () => {
                      setSaving(true);
                      await dispatch(setBookmark(destination, true));
                      setSaving(false);
                    }}
                  />
                </View>
              )}
            </View>
          </View>
        </>
      )}
      <Button
        title={t(editing ? 'Cancel' : 'Back to list')}
        secondary
        onPress={close}
      />
      <Text className={heading}>{t('Choose a stop')}</Text>
      <View className="flex-row flex-wrap gap-2">
        {places.map(place => (
          <Pressable
            key={place.id}
            accessibilityRole="button"
            accessibilityState={{ selected: choice?.id === place.id }}
            onPress={() => choose(place)}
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
