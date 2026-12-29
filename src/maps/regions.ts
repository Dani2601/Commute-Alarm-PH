import type { Feature, MultiLineString } from 'geojson';
import { NativeModules } from 'react-native';
import { getDatabase } from '../database';
import catalog from './catalog.json';

export const regions = catalog;
export type Region = (typeof catalog)[number];
export type SavedRegion = { id: string; bytes: number; savedAt: number };

export function regionURL(region: Region) {
  const host = __DEV__
    ? NativeModules.SourceCode?.getConstants?.().scriptURL?.match(
        /^https?:\/\/[^/]+/,
      )?.[0]
    : undefined;
  return (
    (host ??
      'https://raw.githubusercontent.com/Dani2601/Commute-Alarm-PH/main') +
    '/map-regions/v1/' +
    region.id +
    '.geojson'
  );
}

// Only the geometry is passed to the renderer. A region cannot supply a style,
// external resources, source URLs or permission requests.
export function parseRegion(region: Region, text: string): MultiLineString {
  if (text.length > region.bytes || text.length < region.bytes - 4)
    throw new Error('Unexpected size');
  const feature: Feature<MultiLineString> = JSON.parse(text);
  const geometry = feature.geometry;
  if (
    feature.type !== 'Feature' ||
    feature.properties?.id !== region.id ||
    geometry?.type !== 'MultiLineString' ||
    !Array.isArray(geometry.coordinates) ||
    geometry.coordinates.length !== region.lines ||
    !geometry.coordinates.every(
      line =>
        Array.isArray(line) &&
        line.length >= 2 &&
        line.every(
          point =>
            Array.isArray(point) &&
            point.length === 2 &&
            point.every(Number.isFinite) &&
            point[0] > 120 &&
            point[0] < 122 &&
            point[1] > 14 &&
            point[1] < 15,
        ),
    )
  )
    throw new Error('Invalid streets');
  return { type: 'MultiLineString', coordinates: geometry.coordinates };
}

export async function downloadRegion(
  region: Region,
  controller: AbortController,
) {
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(regionURL(region), {
      signal: controller.signal,
    });
    if (
      !response.ok ||
      Number(response.headers.get('content-length')) > region.bytes
    )
      throw new Error('Region unavailable');
    const text = await response.text();
    parseRegion(region, text);
    const db = await getDatabase();
    if (controller.signal.aborted) throw new Error('Cancelled');
    await db.maps.save(region.id, text);
  } finally {
    clearTimeout(timer);
  }
}

export async function readStreets() {
  const { maps } = await getDatabase();
  const lines: MultiLineString['coordinates'] = [];
  for (const saved of await maps.list()) {
    const region = regions.find(item => item.id === saved.id);
    if (!region) continue;
    const data = await maps.read(saved.id);
    if (!data) continue;
    try {
      const streets = parseRegion(region, data);
      for (const line of streets.coordinates) lines.push(line);
    } catch {
      /* Skip a damaged region without dropping other streets. */
    }
  }
  return { type: 'MultiLineString' as const, coordinates: lines };
}
export function size(bytes: number) {
  return Math.ceil(bytes / 1024) + ' KB';
}
