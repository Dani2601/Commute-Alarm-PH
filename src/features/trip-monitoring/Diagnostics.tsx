import React, { useEffect, useState } from 'react';
import { Alert, AppState, Pressable, Text, View } from 'react-native';
import {
  Activity,
  Battery,
  ChevronDown,
  ChevronUp,
  Clock,
  Flag,
  MapPin,
  Radio,
  Ruler,
  Share2,
  Gauge,
  Target,
  Timer,
  type LucideIcon,
} from 'lucide-react-native';
import { Button } from '../../components/ui';
import { useText } from '../../language';
import { useColors } from '../../theme';
import { formatDistance } from '../../location/distance';
import type { Reading } from '../../location/monitor';
import {
  deviceSample,
  elapsed,
  report,
  shareReport,
  type Metrics,
} from '../../location/diagnostics';

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  const colors = useColors();
  return (
    <View className="flex-row flex-wrap items-center gap-2 border-t border-divider py-3">
      <Icon color={colors.accent} size={18} />
      <Text className="grow font-poppins-medium text-ink">{label}</Text>
      <Text selectable className="shrink font-poppins-semi text-ink">
        {value}
      </Text>
    </View>
  );
}

export function Diagnostics({
  metrics,
  radius,
  reading,
  arrived = false,
}: {
  metrics?: Metrics;
  radius: number;
  reading?: Reading;
  arrived?: boolean;
}) {
  const t = useText();
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const [sample, setSample] =
    useState<Awaited<ReturnType<typeof deviceSample>>>();
  useEffect(() => {
    if (!open) return;
    let closed = false;
    async function refresh() {
      if (AppState.currentState === 'background') return;
      const next = await deviceSample();
      if (!closed) setSample(next);
    }
    refresh();
    const timer = setInterval(refresh, 5000);
    const change = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => {
      closed = true;
      clearInterval(timer);
      change.remove();
    };
  }, [open]);
  const Chevron = open ? ChevronUp : ChevronDown;
  const fix = reading?.status === 'active' ? reading : undefined;
  const battery = sample?.battery;
  const start = metrics?.batteryStart;
  const seconds = metrics && elapsed(metrics);
  const batteryText =
    battery === undefined
      ? '—'
      : start === undefined
      ? battery + '%'
      : start + '% → ' + battery + '%';
  async function share() {
    try {
      const latest = await deviceSample();
      await shareReport(report(metrics, radius, arrived, latest, reading));
    } catch {
      Alert.alert(t('Could not share report.'));
    }
  }
  return (
    <View className="rounded-panel border border-divider bg-surface px-4">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Trip diagnostics')}
        accessibilityState={{ expanded: open }}
        className="min-h-14 flex-row items-center gap-2 py-3 active:opacity-70"
        onPress={() => setOpen(v => !v)}
      >
        <Activity color={colors.accent} size={21} />
        <Text className="flex-1 font-poppins-bold text-[16px] text-ink">
          {t('Trip diagnostics')}
        </Text>
        <Text className="rounded-full bg-tint px-2 py-1 font-poppins-semi text-[12px] text-accent">
          DEV
        </Text>
        <Chevron color={colors.ink} size={19} />
      </Pressable>
      {open && (
        <View className="pb-4">
          <Row
            icon={Radio}
            label={t('Tracking')}
            value={
              sample?.running === undefined
                ? '—'
                : t(sample.running ? 'Running' : 'Stopped')
            }
          />
          {!arrived && (
            <>
              <Row
                icon={MapPin}
                label={t('Coordinates')}
                value={
                  fix
                    ? fix.position.latitude.toFixed(5) +
                      ', ' +
                      fix.position.longitude.toFixed(5)
                    : '—'
                }
              />
              <Row
                icon={Target}
                label={t('Accuracy')}
                value={fix ? '±' + Math.ceil(fix.accuracy) + ' m' : '—'}
              />
              <Row
                icon={Gauge}
                label={t('Speed')}
                value={
                  fix?.speedKmh === undefined ? '—' : fix.speedKmh + ' km/h'
                }
              />
              <Row
                icon={Ruler}
                label={t('Remaining')}
                value={fix ? formatDistance(fix.meters) : '—'}
              />
              <Row
                icon={Timer}
                label={t('GPS gap')}
                value={
                  !fix || metrics?.gap === undefined
                    ? '—'
                    : metrics.gap.toFixed(1) + ' s'
                }
              />
            </>
          )}
          <Row icon={Battery} label={t('Battery')} value={batteryText} />
          <Row
            icon={Clock}
            label={t('Elapsed')}
            value={
              seconds === undefined
                ? '—'
                : Math.floor(seconds / 60) + ' min ' + (seconds % 60) + ' s'
            }
          />
          <Row icon={Flag} label={t('Arrivals')} value={arrived ? '1' : '0'} />
          <Text className="mb-3 mt-1 font-poppins text-[13px] text-muted">
            {t('Reports exclude coordinates and stop names.')}
          </Text>
          <Button title={t('Share report')} icon={Share2} onPress={share} />
        </View>
      )}
    </View>
  );
}
