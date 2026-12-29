// Run with two local Overpass JSON extracts. See docs/guides/maps.md.
import { readFileSync, writeFileSync } from 'node:fs';
const [overview, detail] = process.argv
  .slice(2)
  .map(path => JSON.parse(readFileSync(path, 'utf8')));
const attribution =
  '© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright';
const groups = {
  park: [],
  water: [],
  river: [],
  rail: [],
  road: [],
  artery: [],
};

// Simplify open lines to about two meters, retaining endpoints.
function simplify(points) {
  if (points.length < 3) return points;
  const [x, y] = points[0],
    [u, v] = points.at(-1);
  const dx = u - x,
    dy = v - y;
  let best = 0.00002,
    split = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b] = points[i];
    const t = Math.max(
      0,
      Math.min(1, ((a - x) * dx + (b - y) * dy) / (dx * dx + dy * dy || 1)),
    );
    const d = Math.hypot(a - x - t * dx, b - y - t * dy);
    if (d > best) {
      best = d;
      split = i;
    }
  }
  if (!split) return [points[0], points.at(-1)];
  return [
    ...simplify(points.slice(0, split + 1)).slice(0, -1),
    ...simplify(points.slice(split)),
  ];
}
function line(way) {
  const pts = way.geometry.map(({ lat, lon }) => [
    +lon.toFixed(5),
    +lat.toFixed(5),
  ]);
  return simplify(pts).filter(
    ([x, y], i, p) => !i || p[i - 1][0] !== x || p[i - 1][1] !== y,
  );
}
for (const way of overview.elements) {
  const pts = line(way),
    t = way.tags;
  if (pts.length < 2) continue;
  if (t.natural === 'water' || t.leisure === 'park') {
    if (pts.length >= 4 && way.nodes[0] === way.nodes.at(-1))
      groups[t.natural ? 'water' : 'park'].push([pts]);
  } else if (t.waterway || t.natural) groups.river.push(pts);
  else if (t.railway) groups.rail.push(pts);
  else
    groups[
      /^(primary|trunk|motorway)/.test(t.highway) ? 'artery' : 'road'
    ].push(pts);
}
const features = Object.entries(groups).map(([kind, coordinates]) => ({
  type: 'Feature',
  properties: { kind },
  geometry: {
    type: ['park', 'water'].includes(kind) ? 'MultiPolygon' : 'MultiLineString',
    coordinates,
  },
}));
writeFileSync(
  'src/maps/manila.json',
  // Keep the large coordinate arrays out of Metro's JavaScript AST.
  JSON.stringify({
    geojson: JSON.stringify({
      type: 'FeatureCollection',
      attribution,
      date: overview.osm3s.timestamp_osm_base,
      features,
    }),
  }),
);
const catalog = [];
for (const [id, name, west, south, east, north] of [
  ['makati', 'Makati · BGC', 121.005, 14.531, 121.069, 14.572],
  ['bay', 'Pasay · Manila Bay', 120.96, 14.51, 121.005, 14.572],
  ['manila', 'Manila · Ermita', 120.96, 14.572, 121.02, 14.621],
  ['cubao', 'Cubao · Katipunan', 121.02, 14.594, 121.09, 14.64],
  ['diliman', 'UP Diliman', 121.035, 14.64, 121.09, 14.68],
]) {
  const coordinates = detail.elements
    .filter(
      ({ bounds: b }) =>
        b.maxlat >= south &&
        b.minlat <= north &&
        b.maxlon >= west &&
        b.minlon <= east,
    )
    .map(line)
    .filter(l => l.length >= 2);
  if (!coordinates.length) throw new Error('Empty region ' + id);
  const data = JSON.stringify({
    type: 'Feature',
    properties: { id, attribution, date: detail.osm3s.timestamp_osm_base },
    geometry: { type: 'MultiLineString', coordinates },
  });
  writeFileSync('map-regions/v1/' + id + '.geojson', data);
  catalog.push({
    id,
    name,
    bytes: Buffer.byteLength(data),
    lines: coordinates.length,
    bounds: [west, south, east, north],
  });
}
writeFileSync('src/maps/catalog.json', JSON.stringify(catalog, null, 2) + '\n');
