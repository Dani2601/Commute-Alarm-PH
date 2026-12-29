import type { Alarm, Place, TripRecord } from '../commute';
import type { Execute } from './migrations';

type Row = Record<string, unknown>;
function place(row: Row): Place {
  return {
    id: String(row.id),
    name: String(row.name),
    area: String(row.area),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
  };
}
function alarm(row: Row): Alarm {
  return {
    radius: Number(row.radius),
    vibration: row.vibration === 1,
    repeat: row.repeat_alarm === 1,
  };
}
function alarmValues(value: Alarm) {
  return [value.radius, Number(value.vibration), Number(value.repeat)];
}
export function repositories(execute: Execute) {
  return {
    maps: {
      async list() {
        const { rows } = await execute(
          'SELECT id,bytes,saved_at FROM map_regions ORDER BY id',
        );
        return rows.map(row => ({
          id: String(row.id),
          bytes: Number(row.bytes),
          savedAt: Number(row.saved_at),
        }));
      },
      async read(id: string) {
        const { rows } = await execute(
          'SELECT geojson FROM map_regions WHERE id=?',
          [id],
        );
        return rows[0] ? String(rows[0].geojson) : null;
      },
      async save(id: string, geojson: string) {
        await execute(
          `INSERT OR REPLACE INTO map_regions(id,bytes,saved_at,geojson)
          VALUES (?,length(CAST(? AS BLOB)),?,?)`,
          [id, geojson, Date.now(), geojson],
        );
      },
      async remove(id: string) {
        await execute('DELETE FROM map_regions WHERE id=?', [id]);
      },
    },
    destinations: {
      async search(query: string) {
        // instr treats %, _ and quotes as literal input, including in partial matches.
        const { rows } = await execute(
          `SELECT * FROM destinations
           WHERE instr(lower(name || ' ' || area), lower(?)) > 0
           ORDER BY rowid`,
          [query.trim()],
        );
        return rows.map(place);
      },
      async list() {
        const { rows } = await execute(
          'SELECT * FROM destinations ORDER BY rowid',
        );
        return rows.map(place);
      },
    },
    savedPlaces: {
      async list() {
        const { rows } =
          await execute(`SELECT d.* FROM saved_places s JOIN destinations d ON d.id=s.destination_id
          ORDER BY s.saved_at DESC,d.id`);
        return rows.map(place);
      },
      async save(id: string) {
        await execute(
          'INSERT INTO saved_places (destination_id,saved_at) VALUES (?,?) ON CONFLICT(destination_id) DO NOTHING',
          [id, Date.now()],
        );
      },
      async remove(id: string) {
        await execute('DELETE FROM saved_places WHERE destination_id=?', [id]);
      },
    },
    profile: {
      async language(): Promise<'fil' | 'en' | null> {
        const { rows } = await execute(
          'SELECT language FROM settings WHERE id=1',
        );
        const value = rows[0]?.language;
        return value === 'en' || value === 'fil' ? value : null;
      },
      async save(language: 'fil' | 'en') {
        await execute('UPDATE settings SET language=? WHERE id=1', [language]);
      },
    },
    settings: {
      async read() {
        const { rows } = await execute('SELECT * FROM settings WHERE id=1');
        if (!rows[0]) throw new Error('Missing settings');
        return { dark: rows[0].dark === 1, defaults: alarm(rows[0]) };
      },
      async update(dark: boolean, defaults: Alarm) {
        await execute(
          'UPDATE settings SET dark=?,radius=?,vibration=?,repeat_alarm=? WHERE id=1',
          [Number(dark), ...alarmValues(defaults)],
        );
      },
    },
    history: {
      async clear() {
        await execute('DELETE FROM trip_history');
      },
      async add(trip: TripRecord) {
        await execute(
          `INSERT INTO trip_history (destination_id,radius,vibration,repeat_alarm,status,ended_at)
          VALUES (?,?,?,?,?,?)`,
          [
            trip.place.id,
            ...alarmValues(trip.alarm),
            trip.status,
            trip.endedAt,
          ],
        );
      },
      async list(): Promise<TripRecord[]> {
        const { rows } =
          await execute(`SELECT d.*,t.radius,t.vibration,t.repeat_alarm,t.status,t.ended_at
          FROM trip_history t JOIN destinations d ON d.id=t.destination_id
          ORDER BY t.ended_at DESC,t.id DESC`);
        return rows.map(row => ({
          place: place(row),
          alarm: alarm(row),
          status: row.status as TripRecord['status'],
          endedAt: Number(row.ended_at),
        }));
      },
    },
  };
}
