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
import { clearRecent, remember, Place, places, usePreview } from '../../store';
import { useNav } from '../../navigation/types';

const loadSamples = async () => places;
function Destinations({
  load,
  query,
  clear,
  select,
}: {
  load: () => Promise<Place[]>;
  query: string;
  clear: () => void;
  select: (p: Place) => void;
}) {
  const recent = usePreview(s => s.recent),
    dispatch = useDispatch(),
    c = useColors();
  const [attempt, retry] = useState(0);
  const [items, setItems] = useState<Place[] | 'error' | 'loading'>('loading');
  useEffect(() => {
    let active = true;
    setItems('loading');
    load().then(
      data => {
        if (active) setItems(data);
      },
      () => {
        if (active) setItems('error');
      },
    );
    return () => {
      active = false;
    };
  }, [load, attempt]);
  if (items === 'loading')
    return (
      <>
        <View className="flex-row items-center gap-3">
          <ActivityIndicator color={c.accent} />
          <Text className={heading}>Loading destinations…</Text>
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
        <Button
          title="Try again"
          icon={RefreshCw}
          onPress={() => retry(n => n + 1)}
        />
      </>
    );
  const matches = items.filter(p =>
    (p.name + ' ' + p.area).toLowerCase().includes(query),
  );
  if (!matches.length)
    return (
      <>
        <EmptyState kind="search" />
        <Button title="Clear search" secondary onPress={clear} />
      </>
    );
  const results = query
    ? matches
    : matches.filter(p => !recent.some(r => r.name === p.name));
  return (
    <>
      {!query && recent.length > 0 && (
        <>
          <View className="flex-row items-center justify-between">
            <Text className={heading}>Recent searches</Text>
            <Pressable
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => dispatch(clearRecent())}
            >
              <Text className="font-poppins-semi text-accent">Clear</Text>
            </Pressable>
          </View>
          <Places items={recent} icon={Clock} onSelect={select} />
        </>
      )}
      <Text className={heading}>
        {query ? 'Search results' : 'Popular destinations'}
      </Text>
      <Places items={results} onSelect={select} />
    </>
  );
}

export function Search({
  load = loadSamples,
}: { load?: () => Promise<Place[]> } = {}) {
  const [query, setQuery] = useState(''),
    [picking, setPicking] = useState(false);
  const c = useColors(),
    nav = useNav(),
    dispatch = useDispatch(),
    dark = usePreview(s => s.dark);
  function select(place: Place) {
    dispatch(remember(place));
    nav.navigate('Configure', { place });
  }
  return (
    <Page title="Where to?" back badge={<DemoBadge />}>
      <View className="flex-row items-center gap-3 rounded-full bg-surface px-4">
        <Magnifier color={c.muted} size={22} />
        <TextInput
          accessibilityLabel="Search destinations"
          value={query}
          onChangeText={text => {
            setQuery(text);
            setPicking(false);
          }}
          placeholder="Search a landmark or city"
          placeholderTextColor={c.muted}
          className="min-h-14 flex-1 font-poppins text-[15px] text-ink"
        />
        {!!query && (
          <Pressable
            accessibilityLabel="Clear input"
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
        {picking ? (
          <View className="gap-4 p-4">
            {[
              [places[2], places[4]],
              [places[3], places[1]],
              [places[0], places[5]],
            ].map((row, i) => (
              <View
                key={i}
                className="flex-row items-center justify-between gap-2"
              >
                {row.map(p => (
                  <Pressable
                    accessibilityRole="button"
                    key={p.name}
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
                Pick on map
              </Text>
            </View>
          </Pressable>
        )}
      </View>
      {picking ? (
        <>
          <Text className={heading}>Choose a sample pin</Text>
          <Button
            title="Back to list"
            secondary
            onPress={() => setPicking(false)}
          />
        </>
      ) : (
        <Destinations
          load={load}
          query={query.trim().toLowerCase()}
          clear={() => setQuery('')}
          select={select}
        />
      )}
    </Page>
  );
}
