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
  MapPin,
  RefreshCw,
  Search as Magnifier,
  X,
} from 'lucide-react-native';
import Svg from 'react-native-svg';
import { useDispatch } from 'react-redux';
import { Page, Places, Button, DemoBadge, heading } from '../../components/ui';
import { EmptyState } from '../../components/EmptyState';
import { Streets } from '../../components/PreviewMap';
import { useColors, blue } from '../../theme';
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
    dispatch = useDispatch(),
    dark = usePreview(s => s.dark);
  const term = picking ? '' : query.trim();
  const { items, retry } = useDestinations(term, load);
  const pins = picking && Array.isArray(items) ? items : [];
  function select(place: Place) {
    dispatch(remember(place));
    nav.navigate('Configure', { place });
  }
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
      <View className="overflow-hidden rounded-panel">
        <View className="absolute inset-0">
          <Svg
            width="100%"
            height="100%"
            viewBox="0 0 360 244"
            preserveAspectRatio="xMidYMid slice"
          >
            <Streets dark={dark} />
          </Svg>
        </View>
        {pins.length ? (
          <View className="gap-4 p-4">
            {Array.from({ length: Math.ceil(pins.length / 2) }, (_, i) => (
              <View
                key={i}
                className="flex-row items-center justify-between gap-2"
              >
                {pins.slice(i * 2, i * 2 + 2).map(p => (
                  <Pressable
                    accessibilityRole="button"
                    key={p.id}
                    onPress={() => select(p)}
                    className="min-h-11 shrink flex-row items-center gap-1 rounded-xl bg-surface px-2 active:opacity-60"
                  >
                    <MapPin color={c.accent} size={18} />
                    <Text className="shrink font-poppins-semi text-[13px] text-ink">
                      {p.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ))}
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            className="h-[120px] items-start justify-end p-3 active:opacity-75"
            onPress={() => setPicking(true)}
          >
            <View className="absolute right-[18%] top-6">
              <MapPin size={40} fill={blue} color="white" />
            </View>
            <View className="flex-row items-center gap-2 rounded-full bg-surface px-4 py-2.5">
              <LocateFixed color={c.ink} size={19} />
              <Text className="font-poppins-semi text-[14px] text-ink">
                {t('Pick on map')}
              </Text>
            </View>
          </Pressable>
        )}
      </View>
      {pins.length ? (
        <>
          <Text className={heading}>{t('Choose a sample pin')}</Text>
          <Button
            title={t('Back to list')}
            secondary
            onPress={() => setPicking(false)}
          />
        </>
      ) : (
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
      )}
    </Page>
  );
}
