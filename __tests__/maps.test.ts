import { bounds, circle, coordinate, connection } from '../src/maps/geometry';
import { distanceMeters } from '../src/location/distance';
import { places } from '../src/commute';
import {
  regions,
  parseRegion,
  readStreets,
  downloadRegion,
} from '../src/maps/regions';
import { getDatabase } from '../src/database';

jest.mock('../src/database', () => ({ getDatabase: jest.fn() }));
const maps = { read: jest.fn(), list: jest.fn(), save: jest.fn() };
beforeEach(() => {
  jest.resetAllMocks();
  jest
    .mocked(getDatabase)
    .mockResolvedValue({ maps } as unknown as Awaited<
      ReturnType<typeof getDatabase>
    >);
});
afterEach(() => jest.restoreAllMocks());

test.each([50, 100, 300, 500, 1000, 2000])(
  'the map perimeter matches a %i m alarm',
  radius => {
    const center = places[1];
    const ring = circle(center, radius).coordinates[0];
    expect(ring[0]).toEqual(ring.at(-1));
    for (const [longitude, latitude] of ring) {
      expect(distanceMeters(center, { longitude, latitude })).toBeCloseTo(
        radius,
        4,
      );
    }
  },
);
test('camera and straight line use longitude first and include the rider', () => {
  const from = places[0],
    to = places[1];
  const line = connection(from, to);
  expect(line.coordinates).toEqual([coordinate(from), coordinate(to)]);
  expect(bounds(line.coordinates)).toEqual([
    from.longitude,
    from.latitude,
    to.longitude,
    to.latitude,
  ]);
});
const { file, bytes } = require('../test/regions');
test.each(regions)(
  'the published $id file matches the offline catalog',
  region => {
    const text = file(region.id);
    expect(bytes(text)).toBe(region.bytes);
    expect(parseRegion(region, text).coordinates.length).toBe(region.lines);
    expect(() =>
      parseRegion(region, text.replace(region.id, 'xxxxxx')),
    ).toThrow();
  },
);
test('a malformed region cannot hide other saved streets', async () => {
  maps.list.mockResolvedValue(regions.slice(0, 2));
  maps.read
    .mockResolvedValueOnce('broken')
    .mockResolvedValueOnce(file(regions[1].id));
  expect((await readStreets()).coordinates).toHaveLength(regions[1].lines);
});
test('failed or truncated downloads do not write to storage', async () => {
  const fetcher = jest.spyOn(globalThis, 'fetch');
  fetcher
    .mockResolvedValueOnce({ ok: false } as Response)
    .mockResolvedValueOnce({
      ok: true,
      headers: { get: () => null },
      text: async () => '{}',
    } as unknown as Response);
  for (const i of [1, 2]) {
    await expect(
      downloadRegion(regions[i], new AbortController()),
    ).rejects.toThrow();
  }
  expect(maps.save).not.toHaveBeenCalled();
});
