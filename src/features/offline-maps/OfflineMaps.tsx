import React, { useEffect, useRef, useState } from 'react';
import { Alert, Text, View, Pressable, ActivityIndicator } from 'react-native';
import { Download, Trash2, Layers, MapPin } from 'lucide-react-native';
import { Page, heading, Button } from '../../components/ui';
import { useText } from '../../language';
import { useColors } from '../../theme';
import { getDatabase } from '../../database';
import {
  regions,
  downloadRegion,
  size,
  type Region,
  type SavedRegion,
} from '../../maps/regions';
import { Attribution } from '../../maps/Attribution';

export function OfflineMaps() {
  const t = useText(),
    c = useColors();
  const [saved, setSaved] = useState<SavedRegion[]>();
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState('');
  const request = useRef<AbortController | null>(null);
  async function refresh() {
    setError(false);
    try {
      setSaved(await (await getDatabase()).maps.list());
    } catch {
      setError(true);
    }
  }
  useEffect(() => {
    refresh();
    return () => request.current?.abort();
  }, []);
  async function change(region: Region, remove: boolean) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(region.id);
    try {
      if (remove) await (await getDatabase()).maps.remove(region.id);
      else await downloadRegion(region, controller);
      await refresh();
    } catch {
      Alert.alert(
        t('Map unavailable'),
        t(
          'Check your connection and storage, then try again. Your GPS alerts still work.',
        ),
      );
    } finally {
      request.current = null;
      setBusy('');
    }
  }
  function row(region: Region) {
    const local = saved?.find(item => item.id === region.id);
    const Icon = local ? Trash2 : Download;
    const action = t(local ? 'Delete' : 'Download');
    return (
      <View
        key={region.id}
        className="flex-row items-center gap-3 rounded-panel border border-divider bg-surface p-3"
      >
        <MapPin color={c.accent} size={20} />
        <View className="flex-1">
          <Text className="font-poppins-semi text-ink">{region.name}</Text>
          <Text className="font-poppins text-muted text-[13px]">
            {size(local?.bytes ?? region.bytes)}
          </Text>
        </View>
        {busy === region.id ? (
          <ActivityIndicator accessibilityLabel={action} color={c.accent} />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action + ' ' + region.name}
            disabled={!!busy}
            onPress={() =>
              local
                ? Alert.alert(t('Delete offline map?'), region.name, [
                    { text: t('Cancel'), style: 'cancel' },
                    {
                      text: t('Delete'),
                      style: 'destructive',
                      onPress: () => change(region, true),
                    },
                  ])
                : change(region, false)
            }
            className="min-h-11 min-w-11 items-center justify-center rounded-xl bg-tint px-2 active:opacity-60"
          >
            <Icon size={19} color={c.accent} />
            {!local && (
              <Text className="font-poppins-medium text-accent text-[12px]">
                {action}
              </Text>
            )}
          </Pressable>
        )}
      </View>
    );
  }
  const downloaded = regions.filter(r => saved?.some(s => s.id === r.id));
  const available = regions.filter(r => !downloaded.includes(r));
  return (
    <Page title={t('Offline maps')} back>
      <Text className="font-poppins text-muted">
        {t('GPS alerts work without map downloads.')}
      </Text>
      <View className="flex-row items-center gap-3 rounded-panel bg-surface p-4">
        <Layers color={c.accent} size={28} />
        <View className="flex-1">
          <Text className={heading}>Metro Manila</Text>
          <Text className="font-poppins text-muted">
            {t('Included · major roads and parks')}
          </Text>
        </View>
      </View>
      {error ? (
        <Button title={t('Try again')} onPress={refresh} />
      ) : !saved ? (
        <ActivityIndicator color={c.accent} />
      ) : (
        <>
          {!!downloaded.length && (
            <>
              <Text className={heading}>
                {t('Saved regions')} ·{' '}
                {size(saved.reduce((sum, r) => sum + r.bytes, 0))}
              </Text>
              {downloaded.map(row)}
            </>
          )}
          {!!available.length && (
            <>
              <Text className={heading}>{t('Available regions')}</Text>
              <Text className="font-poppins text-muted">
                {t('Download local streets for the areas around sample stops.')}
              </Text>
              {available.map(row)}
            </>
          )}
        </>
      )}
      <Attribution />
    </Page>
  );
}
