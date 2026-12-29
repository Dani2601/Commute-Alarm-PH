export type Point = { latitude: number; longitude: number };
export type Fix = Point & { accuracy: number; timestamp: number };

const radians = Math.PI / 180;
const earthRadius = 6371008.8;
export function validPoint(p: Point) {
  return (
    Number.isFinite(p.latitude) &&
    Math.abs(p.latitude) <= 90 &&
    Number.isFinite(p.longitude) &&
    Math.abs(p.longitude) <= 180
  );
}

export function distanceMeters(from: Point, to: Point) {
  if (!validPoint(from) || !validPoint(to))
    throw new RangeError('Invalid coordinates');
  const lat = (to.latitude - from.latitude) * radians;
  const lon = (to.longitude - from.longitude) * radians;
  const a =
    Math.sin(lat / 2) ** 2 +
    Math.cos(from.latitude * radians) *
      Math.cos(to.latitude * radians) *
      Math.sin(lon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function formatDistance(meters: number) {
  const rounded = Math.round(meters);
  return rounded >= 1000
    ? Number((rounded / 1000).toFixed(1)) + ' km'
    : rounded + ' m';
}
