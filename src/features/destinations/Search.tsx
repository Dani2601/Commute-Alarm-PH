import { useText } from '../../language';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Clock,
  LocateFixed,
  RefreshCw,
  Search as Magnifier,
  X,
} from 'lucide-react-native';
import { Picker } from '../offline-maps/Picker';
import { useDispatch } from 'react-redux';
import { Page, Places, Button, DemoBadge, heading } from '../../components/ui';
import { EmptyState } from '../../components/EmptyState';
import { useColors } from '../../theme';
import { clearRecent, remember, Place, usePreview } from '../../store';
import { useNav } from '../../navigation/types';
import { getDatabase } from '../../database';

async function searchDestinations(query: string) {
  const { destinations } = await getDatabase();
  return query ? destinations.search(query) : destinations.list();
}

type Loader = (query: string) => Promise<Place[]>;
type Items = Place[] | 'error' | 'loading';

function useDestinations(query: string, load: Loader) {
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<{ query: string; items: Items }>({
    query,
    items: 'loading',
  });
  useEffect(() => {
    let active = true;
    setResult({ query, items: 'loading' });
    async function run() {
      try {
        const data = await load(query);
        if (active) setResult({ query, items: data });
      } catch {
        if (active) setResult({ query, items: 'error' });
      }
    }
    // Load the catalog immediately on entry or clear. Only debounce typing.
    const timer = query ? setTimeout(run, 250) : undefined;
    if (!query) run();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [load, query, attempt]);
  const items: Items = result.query === query ? result.items : 'loading';
  return { items, retry: () => retry(n => n + 1) };
}

function Destinations({
  items,
  query,
  clear,
  select,
  retry,
}: {
  items: Items;
  query: string;
  clear: () => void;
  select: (p: Place) => void;
  retry: () => void;
}) {
  const t = useText();
  const recentChoices = usePreview(s => s.recent),
    dispatch = useDispatch(),
    c = useColors();
  if (items === 'loading')
    return (
      <>
        <View className="flex-row items-center gap-3">
          <ActivityIndicator color={c.accent} />
          <Text className={heading}>{t('Loading destinations\u2026')}</Text>
        </View>
        <View className="rounded-panel bg-surface">
          {[0, 1, 2, 3].map(i => (
            <View key={i} className="flex-row items-center gap-3 p-3">
              <View className="h-11 w-11 rounded-xl bg-divider" />
              <View className="flex-1 gap-2">
                <View className="h-3 w-3/4 rounded-full bg-divider" />
                <View className="h-3 w-1/2 rounded-full bg-divider" />
              </View>
            </View>
          ))}
        </View>
      </>
    );
  if (items === 'error')
    return (
      <>
        <EmptyState kind="error" />
        <Button title={t('Try again')} icon={RefreshCw} onPress={retry} />
      </>
    );
  if (!items.length)
    return (
      <>
        <EmptyState kind="search" />
        <Button title={t('Clear search')} secondary onPress={clear} />
      </>
    );
  const recent = query
    ? []
    : recentChoices.flatMap(choice => items.filter(p => p.id === choice.id));
  const results = items.filter(p => !recent.some(r => r.id === p.id));
  return (
    <>
      {!query && recent.length > 0 && (
        <>
          <View className="flex-row items-center justify-between">
            <Text className={heading}>{t('Recent searches')}</Text>
            <Pressable
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => dispatch(clearRecent())}
            >
              <Text className="font-poppins-semi text-accent">
                {t('Clear')}
              </Text>
            </Pressable>
          </View>
          <Places items={recent} icon={Clock} onSelect={select} />
        </>
      )}
      {results.length > 0 && (
        <>
          <Text className={heading}>
            {t(query ? 'Search results' : 'Popular destinations')}
          </Text>
          <Places items={results} onSelect={select} />
        </>
      )}
    </>
  );
}

export function Search({ load = searchDestinations }: { load?: Loader } = {}) {
  const t = useText();
  const [query, setQuery] = useState(''),
    [picking, setPicking] = useState(false);
  const c = useColors(),
    nav = useNav(),
    dispatch = useDispatch();
  const term = picking ? '' : query.trim();
  const { items, retry } = useDestinations(term, load);
  const pins = picking && Array.isArray(items) ? items : [];
  function select(place: Place) {
    dispatch(remember(place));
    nav.navigate('Configure', { place });
  }
  if (pins.length)
    return (
      <Page title={t('Pick on map')} back>
        <Picker places={pins} select={select} close={() => setPicking(false)} />
      </Page>
    );
  return (
    <Page title={t('Where to?')} back badge={<DemoBadge />}>
      <View className="flex-row items-center gap-3 rounded-full bg-surface px-4">
        <Magnifier color={c.muted} size={22} />
        <TextInput
          accessibilityLabel={t('Search destinations')}
          value={query}
          onChangeText={text => {
            setQuery(text);
            setPicking(false);
          }}
          placeholder={t('Search a landmark or city')}
          placeholderTextColor={c.muted}
          className="min-h-14 flex-1 font-poppins text-[15px] text-ink"
        />
        {!!query && (
          <Pressable
            accessibilityLabel={t('Clear input')}
            accessibilityRole="button"
            hitSlop={10}
            className="rounded-full bg-divider p-1"
            onPress={() => setQuery('')}
          >
            <X color={c.muted} size={16} />
          </Pressable>
        )}
      </View>
      <Button
        title={t('Pick on map')}
        icon={LocateFixed}
        secondary
        onPress={() => setPicking(true)}
      />
      <Destinations
        items={items}
        retry={retry}
        query={term}
        clear={() => {
          setPicking(false);
          setQuery('');
        }}
        select={select}
      />
    </Page>
  );
}
