import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { MapPin } from 'lucide-react-native';
import type { Place } from '../../commute';
import { useText } from '../../language';
import { useColors } from '../../theme';
import { findPlaces, type Match } from '../../maps/search';
import { SearchField } from './SearchField';

export function MapSearch({
  places,
  choose,
}: {
  places: Place[];
  choose: (place: Place) => void;
}) {
  const t = useText(),
    c = useColors();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Match[]>();
  const term = query.trim();
  useEffect(() => {
    if (!term) return;
    const timer = setTimeout(() => setResults(findPlaces(term, places)), 250);
    return () => clearTimeout(timer);
  }, [term, places]);
  function change(value: string) {
    if (value.trim() !== term) {
      setResults(undefined);
    }
    setQuery(value);
  }
  return (
    <View className="absolute inset-x-3 top-3 gap-1">
      <SearchField
        label={t('Search places or streets')}
        value={query}
        change={change}
      />
      {!!term && (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          className="max-h-[235px] rounded-panel border border-divider bg-surface"
          contentContainerClassName="px-3"
        >
          {!results ? (
            <ActivityIndicator className="my-4" color={c.accent} />
          ) : results.length === 0 ? (
            <Text
              accessibilityLiveRegion="polite"
              className="py-4 font-poppins text-muted"
            >
              {t('No matches found')}
            </Text>
          ) : (
            results.map(({ place, category, region }) => (
              <Pressable
                key={place.id}
                accessibilityRole="button"
                onPress={() => {
                  Keyboard.dismiss();
                  change('');
                  choose(place);
                }}
                className="flex-row items-center gap-3 border-b border-divider py-2 min-h-14 active:opacity-60"
              >
                <MapPin size={19} color={c.accent} />
                <View className="flex-1">
                  <Text className="font-poppins-semi text-ink">
                    {place.name}
                  </Text>
                  <Text className="font-poppins text-xs text-muted">
                    {category ? t(category) + ' · ' : ''}
                    {region ?? place.area}
                  </Text>
                </View>
              </Pressable>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}
