import type { Alarm, Place, TripRecord } from '../commute';
import type { Connection, Execute } from './migrations';

type Row = Record<string, unknown>;
function place(row: Row): Place {
  return {
    id: String(row.id),
    ...(row.icon ? { icon: row.icon as Place['icon'] } : {}),
    ...(row.shortcut ? { shortcut: row.shortcut as Place['shortcut'] } : {}),
    name: String(row.name),
    area: String(row.area),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
  };
}
function alarm(row: Row): Alarm {
  return {
    radius: Number(row.radius),
    ...(row.sound === 'chime' || row.sound === 'pulse'
      ? { sound: row.sound }
      : {}),
    vibration: row.vibration === 1,
    repeat: row.repeat_alarm === 1,
  };
}
function alarmValues(value: Alarm) {
  return [
    value.radius,
    Number(value.vibration),
    Number(value.repeat),
    value.sound ?? 'default',
  ];
}
// A pin belongs to its bookmarks and trip records. Browsing never creates a row.
async function retainPin(write: Execute, p: Place) {
  if (!p.id.startsWith('pin:')) return;
  await write(
    'INSERT INTO destinations (id,name,area,latitude,longitude) VALUES (?,?,?,?,?) ON CONFLICT(id) DO NOTHING',
    [p.id, p.name, p.area, p.latitude, p.longitude],
  );
}
async function prunePins(write: Execute) {
  await write(`DELETE FROM destinations WHERE id GLOB 'pin:*'
    AND id NOT IN (SELECT destination_id FROM saved_places)
    AND id NOT IN (SELECT destination_id FROM trip_history)`);
}
const visible = `(id NOT GLOB 'pin:*' OR id IN (SELECT destination_id FROM saved_places))`;
export function repositories(db: Connection) {
  const { execute } = db;
  return {
    destinations: {
      async search(query: string) {
        // instr treats %, _ and quotes as literal input, including in partial matches.
        const { rows } = await execute(
          `SELECT * FROM destinations
           WHERE ${visible} AND instr(lower(name || ' ' || area), lower(?)) > 0
           ORDER BY rowid`,
          [query.trim()],
        );
        return rows.map(place);
      },
      async list() {
        const { rows } = await execute(
          `SELECT * FROM destinations WHERE ${visible} ORDER BY rowid`,
        );
        return rows.map(place);
      },
    },
    savedPlaces: {
      async list() {
        const { rows } =
          await execute(`SELECT d.*,s.icon,s.shortcut FROM saved_places s JOIN destinations d ON d.id=s.destination_id
          ORDER BY s.saved_at DESC,d.id`);
        return rows.map(place);
      },
      async save(destination: Place | string) {
        await db.transaction(async write => {
          if (typeof destination !== 'string')
            await retainPin(write, destination);
          const id =
            typeof destination === 'string' ? destination : destination.id;
          await write(
            'INSERT INTO saved_places (destination_id,saved_at) VALUES (?,?) ON CONFLICT(destination_id) DO NOTHING',
            [id, Date.now()],
          );
        });
      },
      async edit(previousId: string | undefined, destination: Place) {
        await db.transaction(async write => {
          await retainPin(write, destination);
          if (previousId && previousId !== destination.id)
            await write('DELETE FROM saved_places WHERE destination_id=?', [
              previousId,
            ]);
          if (destination.shortcut)
            await write(
              'UPDATE saved_places SET shortcut=NULL WHERE shortcut=?',
              [destination.shortcut],
            );
          await write(
            `INSERT INTO saved_places(destination_id,saved_at,icon,shortcut) VALUES (?,?,?,NULLIF(?,''))
            ON CONFLICT(destination_id) DO UPDATE SET icon=excluded.icon,shortcut=excluded.shortcut,saved_at=excluded.saved_at`,
            [
              destination.id,
              Date.now(),
              destination.icon ?? 'Star',
              destination.shortcut ?? '',
            ],
          );
          await prunePins(write);
        });
      },
      async remove(id: string) {
        await db.transaction(async write => {
          await write('DELETE FROM saved_places WHERE destination_id=?', [id]);
          await prunePins(write);
        });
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
          'UPDATE settings SET dark=?,radius=?,vibration=?,repeat_alarm=?,sound=? WHERE id=1',
          [Number(dark), ...alarmValues(defaults)],
        );
      },
    },
    history: {
      async remove(id: number) {
        await db.transaction(async write => {
          await write('DELETE FROM trip_history WHERE id=?', [id]);
          await prunePins(write);
        });
      },
      async clear() {
        await db.transaction(async write => {
          await write('DELETE FROM trip_history');
          await prunePins(write);
        });
      },
      async add(trip: TripRecord) {
        let id = 0;
        await db.transaction(async write => {
          await retainPin(write, trip.place);
          await write(
            `INSERT INTO trip_history (destination_id,radius,vibration,repeat_alarm,sound,status,ended_at)
          VALUES (?,?,?,?,?,?,?)`,
            [
              trip.place.id,
              ...alarmValues(trip.alarm),
              trip.status,
              trip.endedAt,
            ],
          );
          const result = await write('SELECT last_insert_rowid() AS id');
          id = Number(result.rows[0].id);
        });
        return id;
      },
      async list(): Promise<TripRecord[]> {
        const { rows } =
          await execute(`SELECT d.*,t.id AS trip_id,t.sound,t.radius,t.vibration,t.repeat_alarm,t.status,t.ended_at
          FROM trip_history t JOIN destinations d ON d.id=t.destination_id
          ORDER BY t.ended_at DESC,t.id DESC`);
        return rows.map(row => ({
          id: Number(row.trip_id),
          place: place(row),
          alarm: alarm(row),
          status: row.status as TripRecord['status'],
          endedAt: Number(row.ended_at),
        }));
      },
    },
  };
}
