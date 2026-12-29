import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Search as Magnifier } from 'lucide-react-native';
import { Page, Places } from '../../components/ui';
import { useColors } from '../../theme';
import { places } from '../../store';

export function Search() {
  const [query, setQuery] = useState(''),
    c = useColors();
  const matches = places.filter(p =>
    (p.name + ' ' + p.area).toLowerCase().includes(query.toLowerCase().trim()),
  );
  return (
    <Page title="Where to?" back>
      <View className="flex-row items-center gap-3 rounded-control bg-surface px-4">
        <Magnifier color={c.muted} size={22} />
        <TextInput
          accessibilityLabel="Search destinations"
          value={query}
          onChangeText={setQuery}
          placeholder="Search a landmark or city"
          placeholderTextColor={c.muted}
          clearButtonMode="while-editing"
          className="min-h-14 flex-1 font-poppins text-[15px] text-ink"
        />
      </View>
      <Text className="font-poppins-semi text-[17px] text-ink">
        {query ? 'Search results' : 'Popular destinations'}
      </Text>
      <Places
        items={matches}
        empty="No sample places match. Try Manila or Makati."
      />
    </Page>
  );
}
