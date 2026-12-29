import type { Polygon, LineString } from 'geojson';
import type { Point } from '../location/distance';
type Coordinate = [number, number];
export const coordinate = (point: Point): Coordinate => [
  point.longitude,
  point.latitude,
];

// Direct spherical geodesic using the same mean earth radius as distanceMeters.
export function circle(point: Point, meters: number): Polygon {
  const rad = Math.PI / 180;
  const lat = point.latitude * rad;
  const d = meters / 6371008.8;
  const ring: Coordinate[] = [];
  for (let i = 0; i < 96; i++) {
    const bearing = (i * Math.PI) / 48;
    const y = Math.asin(
      Math.sin(lat) * Math.cos(d) +
        Math.cos(lat) * Math.sin(d) * Math.cos(bearing),
    );
    const x = Math.atan2(
      Math.sin(bearing) * Math.sin(d) * Math.cos(lat),
      Math.cos(d) - Math.sin(lat) * Math.sin(y),
    );
    ring.push([point.longitude + x / rad, y / rad]);
  }
  ring.push(ring[0]);
  return { type: 'Polygon', coordinates: [ring] };
}

export function bounds(points: number[][]): [number, number, number, number] {
  const xs = points.map(p => p[0]),
    ys = points.map(p => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
export const connection = (current: Point, destination: Point): LineString => ({
  type: 'LineString',
  coordinates: [coordinate(current), coordinate(destination)],
});
