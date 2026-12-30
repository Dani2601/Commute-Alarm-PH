import { bounds, circle, coordinate, connection } from '../src/maps/geometry';
import { distanceMeters } from '../src/location/distance';
import { places } from '../src/commute';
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
