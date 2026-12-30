import type { Place } from '../commute';
import { customStop, inside, philippines } from './geometry';

export type Match = { place: Place; category?: string; region?: string };
type Label = [number, number, string, string, string?];
// Load the gazetteer on the first search. It contains no renderable map layers.
let labels: Label[] | undefined;

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
const searchKey = new WeakMap<Label, string>();
function key(label: Label) {
  let value = searchKey.get(label);
  if (value === undefined) {
    value = normalize(label[2]);
    searchKey.set(label, value);
  }
  return value;
}

export function findPlaces(query: string, places: Place[]): Match[] {
  const q = normalize(query);
  if (!q) return [];
  const ranked: Match[][] = [[], [], [], []];
  const seen = new Set<string>();
  function add(
    place: Place,
    score: number,
    category?: string,
    region?: string,
  ) {
    const id =
      normalize(place.name) +
      '/' +
      place.latitude.toFixed(1) +
      '/' +
      place.longitude.toFixed(1);
    if (seen.has(id) || ranked[score].length >= 6) return;
    seen.add(id);
    ranked[score].push({ place, category, region });
  }
  for (const place of places) {
    const name = normalize(place.name);
    if (name.includes(q) || normalize(place.area).includes(q))
      add(place, name === q ? 0 : name.startsWith(q) ? 1 : 2);
  }
  labels ??= JSON.parse(require('./places.json')) as Label[];
  for (const label of labels) {
    const [longitude, latitude, name, category, region] = label;
    const value = key(label);
    const score =
      value === q
        ? 0
        : value.startsWith(q)
        ? 1
        : value.includes(q)
        ? 2
        : region && category.toLowerCase().startsWith(q)
        ? 3
        : -1;
    if (
      score < 0 ||
      ranked[score].length >= 6 ||
      !inside([longitude, latitude], philippines)
    )
      continue;
    add(customStop({ longitude, latitude }, name), score, category, region);
  }
  return ranked.flat().slice(0, 6);
}
