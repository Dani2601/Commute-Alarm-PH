import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Page, heading } from '../../components/ui';
import { placeIcons } from '../../components/placeIcons';
import { slots, type Shortcut, places } from '../../commute';
import { useColors } from '../../theme';
import { useText } from '../../language';
import type { Routes } from '../../navigation/types';
import { TripMap } from '../../maps/TripMap';
import { customStop } from '../../maps/geometry';
import { Picker } from '../map-picker/Picker';
import { useAppDispatch, usePreview } from '../../store';
import { editBookmark } from '../../store/persistence';

export function EditPlace({
  route: {
    params: { place, slot },
  },
  navigation,
}: NativeStackScreenProps<Routes, 'EditPlace'>) {
  const t = useText(),
    c = useColors(),
    dispatch = useAppDispatch();
  const saved = usePreview(s => s.saved);
  const [location, move] = useState(place);
  const [picking, pick] = useState(false);
  const [name, rename] = useState(place.name);
  const [icon, choose] = useState(place.icon ?? slot ?? 'Star');
  const [shortcut, assign] = useState<Shortcut | undefined>(
    slot ?? place.shortcut,
  );
  const [saving, setSaving] = useState(false);
  const previous = slot ? saved.find(p => p.shortcut === slot) : place;
  if (picking)
    return (
      <Page title={t('Change location')} back>
        <Picker
          editing
          places={[...places, ...saved.filter(p => p.id.startsWith('pin:'))]}
          close={() => pick(false)}
          select={p => {
            move(p);
            if (name === location.name) rename(p.name);
            pick(false);
          }}
        />
      </Page>
    );
  async function save() {
    if (saving || !name.trim()) return;
    setSaving(true);
    const point =
      name.trim() === location.name
        ? location
        : customStop(location, name.trim());
    const ok = await dispatch(
      editBookmark(previous?.id, { ...point, icon, shortcut }),
    );
    if (ok) navigation.goBack();
    else setSaving(false);
  }
  return (
    <Page title={t('Edit saved place')} back>
      <TripMap place={location} />
      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          <Text className={heading}>{location.name}</Text>
          <Text className="font-poppins text-muted">{location.area}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          className="min-h-11 justify-center"
          onPress={() => pick(true)}
        >
          <Text className="font-poppins-semi text-accent">
            {t('Change location')}
          </Text>
        </Pressable>
      </View>
      <Text className={heading}>{t('Name')}</Text>
      <TextInput
        value={name}
        onChangeText={rename}
        maxLength={60}
        accessibilityLabel={t('Name')}
        className="bg-surface rounded-control border border-divider min-h-14 px-4 text-ink font-poppins-medium"
      />
      <Text className={heading}>{t('Icon')}</Text>
      <View className="flex-row gap-2 flex-wrap">
        {(Object.keys(placeIcons) as (keyof typeof placeIcons)[]).map(key => {
          const Icon = placeIcons[key];
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={t('Icon') + ' ' + t(key)}
              accessibilityState={{ selected: icon === key }}
              onPress={() => choose(key)}
              className={
                'flex-1 min-w-11 h-14 items-center justify-center rounded-control border-2 ' +
                (icon === key
                  ? 'border-primary bg-tint'
                  : 'border-divider bg-surface')
              }
            >
              <Icon color={c.accent} size={23} />
            </Pressable>
          );
        })}
      </View>
      <Text className={heading}>{t('Quick destination')}</Text>
      <View className="flex-row flex-wrap gap-2">
        {([undefined, ...slots] as const).map(key => (
          <Pressable
            key={key ?? 'None'}
            accessibilityRole="button"
            accessibilityState={{ selected: shortcut === key }}
            onPress={() => assign(key)}
            className={
              'grow items-center justify-center min-h-11 px-2 rounded-xl ' +
              (shortcut === key ? 'bg-primary' : 'bg-surface')
            }
          >
            <Text
              className={
                'font-poppins-semi ' +
                (shortcut === key ? 'text-white' : 'text-ink')
              }
            >
              {t(key ?? 'None')}
            </Text>
          </Pressable>
        ))}
      </View>
      <Button
        title={t('Save changes')}
        onPress={save}
        disabled={saving || !name.trim()}
      />
    </Page>
  );
}
