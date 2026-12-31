import { places } from '../commute';

export type Execute = (
  sql: string,
  params?: (string | number)[],
) => Promise<{ rows: Record<string, unknown>[] }>;
export type Connection = {
  execute: Execute;
  transaction: (work: (execute: Execute) => Promise<void>) => Promise<void>;
  close: () => void;
};

const migrations: ((execute: Execute) => Promise<void>)[] = [
  async execute => {
    await execute(`CREATE TABLE destinations (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      area TEXT NOT NULL,
      latitude REAL NOT NULL CHECK(latitude BETWEEN -90 AND 90),
      longitude REAL NOT NULL CHECK(longitude BETWEEN -180 AND 180)
    )`);
    await execute(`CREATE TABLE saved_places (
      destination_id TEXT PRIMARY KEY NOT NULL REFERENCES destinations(id),
      saved_at INTEGER NOT NULL
    )`);
    await execute(`CREATE TABLE settings (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      dark INTEGER NOT NULL CHECK(dark IN (0,1)),
      radius INTEGER NOT NULL CHECK(radius > 0),
      vibration INTEGER NOT NULL CHECK(vibration IN (0,1)),
      repeat_alarm INTEGER NOT NULL CHECK(repeat_alarm IN (0,1))
    )`);
    await execute(
      'INSERT INTO settings (id,dark,radius,vibration,repeat_alarm) VALUES (1,0,500,1,0)',
    );
    await execute(`CREATE TABLE trip_history (
      id INTEGER PRIMARY KEY,
      destination_id TEXT NOT NULL REFERENCES destinations(id),
      radius INTEGER NOT NULL CHECK(radius > 0),
      vibration INTEGER NOT NULL CHECK(vibration IN (0,1)),
      repeat_alarm INTEGER NOT NULL CHECK(repeat_alarm IN (0,1)),
      status TEXT NOT NULL CHECK(status IN ('Completed','Cancelled')),
      ended_at INTEGER NOT NULL
    )`);
    await execute(
      'CREATE INDEX trips_by_date ON trip_history(ended_at DESC,id DESC)',
    );
    for (const p of places) {
      await execute(
        'INSERT INTO destinations (id,name,area,latitude,longitude) VALUES (?,?,?,?,?)',
        [p.id, p.name, p.area, p.latitude, p.longitude],
      );
    }
  },
  async execute => {
    await execute(
      "ALTER TABLE settings ADD COLUMN language TEXT CHECK(language IN ('en','fil'))",
    );
  },
  async execute => {
    await execute(`CREATE TABLE map_regions (
      id TEXT PRIMARY KEY NOT NULL,
      bytes INTEGER NOT NULL CHECK(bytes > 0),
      saved_at INTEGER NOT NULL,
      geojson TEXT NOT NULL
    )`);
  },
  async execute => {
    // Remove obsolete map downloads only. Saved stops and trips reference destinations.
    await execute('DROP TABLE IF EXISTS map_regions');
  },
  async execute => {
    await execute(
      "ALTER TABLE settings ADD COLUMN sound TEXT NOT NULL DEFAULT 'default'",
    );
    await execute(
      "ALTER TABLE trip_history ADD COLUMN sound TEXT NOT NULL DEFAULT 'default'",
    );
    await execute('ALTER TABLE saved_places ADD COLUMN icon TEXT');
    await execute('ALTER TABLE saved_places ADD COLUMN shortcut TEXT');
    await execute(
      'CREATE UNIQUE INDEX shortcut_slot ON saved_places(shortcut)',
    );
  },
];

export async function migrate(db: Connection) {
  await db.execute('PRAGMA foreign_keys = ON');
  const { rows } = await db.execute('PRAGMA foreign_keys');
  if (rows[0]?.foreign_keys !== 1) throw new Error('Foreign keys unavailable');
  await db.transaction(async execute => {
    const result = await execute('PRAGMA user_version');
    const version = Number(result.rows[0]?.user_version);
    if (
      !Number.isInteger(version) ||
      version < 0 ||
      version > migrations.length
    )
      throw new Error('Unsupported ParaPo database version');
    for (let i = version; i < migrations.length; i++) {
      await migrations[i](execute);
      await execute('PRAGMA user_version = ' + (i + 1));
    }
  });
}
