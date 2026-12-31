const { connection } = require('../test/sqlite');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
const { places, defaults } = require('../src/commute');
const { createDatabaseService } = require('../src/database/service');

let dir, file, db, connect, getDatabase;
const undoV5 = `DROP INDEX shortcut_slot;
ALTER TABLE saved_places DROP COLUMN shortcut;
ALTER TABLE saved_places DROP COLUMN icon;
ALTER TABLE trip_history DROP COLUMN sound;
ALTER TABLE settings DROP COLUMN sound;`;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'parapo-'));
  file = join(dir, 'test.sqlite');
  connect = jest.fn(() => {
    db = new DatabaseSync(file, { enableForeignKeyConstraints: false });
    return connection(db, () => {
      db = undefined;
    });
  });
  getDatabase = createDatabaseService(connect);
});
afterEach(() => {
  db?.close();
  db = undefined;
  rmSync(dir, { recursive: true, force: true });
});

test('concurrent startup seeds one catalog and no demo activity', async () => {
  const [a, b] = await Promise.all([getDatabase(), getDatabase()]);
  expect(a).toBe(b);
  expect(connect).toHaveBeenCalledTimes(1);
  expect(await a.destinations.list()).toEqual(places);
  expect(await a.settings.read()).toEqual({ dark: false, defaults });
  expect(await a.savedPlaces.list()).toEqual([]);
  expect(await a.history.list()).toEqual([]);
  expect(db.prepare('PRAGMA user_version').get().user_version).toBe(5);
});

test('a restart preserves bookmarks, preferences and ordered trip snapshots', async () => {
  const repo = await getDatabase();
  const place = places[1],
    alarm = { radius: 1000, vibration: false, repeat: true };
  await repo.savedPlaces.save(place.id);
  await repo.savedPlaces.save(place.id);
  await repo.settings.update(true, alarm);
  const trip = {
    place,
    alarm: defaults,
    status: 'Completed',
    endedAt: 1700000000000,
  };
  const cancelled = { ...trip, status: 'Cancelled', alarm };
  await repo.history.add(trip);
  await repo.history.add(cancelled);
  db.close();
  const next = await createDatabaseService(connect)();
  expect(await next.destinations.list()).toEqual(places);
  expect(await next.savedPlaces.list()).toEqual([place]);
  expect(await next.settings.read()).toEqual({ dark: true, defaults: alarm });
  expect(await next.history.list()).toEqual([
    { ...cancelled, id: 2 },
    { ...trip, id: 1 },
  ]);
  await next.savedPlaces.remove(place.id);
  expect(await next.savedPlaces.list()).toEqual([]);
  expect(await next.history.list()).toHaveLength(2);
});

test('foreign keys and alarm constraints reject invalid writes', async () => {
  const repo = await getDatabase();
  await expect(repo.savedPlaces.save("missing' OR 1=1")).rejects.toThrow(
    /FOREIGN KEY/,
  );
  await expect(
    repo.settings.update(true, { ...defaults, radius: 0 }),
  ).rejects.toThrow(/CHECK/);
  expect(await repo.settings.read()).toEqual({ dark: false, defaults });
});

test('a failed migration rolls back and a later attempt can recover', async () => {
  const setup = new DatabaseSync(file);
  setup.exec('CREATE TABLE trip_history (legacy TEXT)');
  setup.close();
  await expect(getDatabase()).rejects.toThrow(/already exists/);
  expect(db).toBeUndefined();
  const check = new DatabaseSync(file);
  expect(check.prepare('PRAGMA user_version').get().user_version).toBe(0);
  expect(
    check.prepare("SELECT name FROM sqlite_master WHERE type='table'").all(),
  ).toEqual([{ name: 'trip_history' }]);
  check.exec('DROP TABLE trip_history');
  check.close();
  expect(await (await getDatabase()).destinations.list()).toEqual(places);
});

test('a newer schema is left untouched', async () => {
  const setup = new DatabaseSync(file);
  setup.exec('PRAGMA user_version=99');
  setup.close();
  await expect(getDatabase()).rejects.toThrow(/Unsupported/);
  const check = new DatabaseSync(file);
  expect(check.prepare('PRAGMA user_version').get().user_version).toBe(99);
  check.close();
});

test('search reads the catalog and matches literal fragments in name, area and city', async () => {
  const { destinations } = await getDatabase();
  const extra = {
    id: 'new-place',
    name: "O'Brien 50%_Stop",
    area: 'San Juan City',
    latitude: 14.6,
    longitude: 121.03,
  };
  db.prepare(
    'INSERT INTO destinations (id,name,area,latitude,longitude) VALUES (?,?,?,?,?)',
  ).run(extra.id, extra.name, extra.area, extra.latitude, extra.longitude);
  expect(await destinations.search('  Mrt stA ')).toEqual([places[1]]);
  expect(await destinations.search('cuBAO')).toEqual([places[4]]);
  expect(await destinations.search('QUEZON city')).toEqual([
    places[2],
    places[4],
    places[6],
  ]);
  expect(await destinations.search("o'brien")).toEqual([extra]);
  expect(await destinations.search('%_')).toEqual([extra]);
  expect(await destinations.search("' OR 1=1 --")).toEqual([]);
  expect(await destinations.search('  ')).toEqual(await destinations.list());
});

test('version 1 upgrades keep existing preferences and remember the onboarding choice', async () => {
  const first = await getDatabase();
  await first.settings.update(true, defaults);
  db.exec(
    undoV5 + 'ALTER TABLE settings DROP COLUMN language; PRAGMA user_version=1',
  );
  db.close();
  const next = await createDatabaseService(connect)();
  expect(await next.settings.read()).toEqual({ dark: true, defaults });
  expect(await next.profile.language()).toBeNull();
  await next.profile.save('fil');
  db.close();
  const again = await createDatabaseService(connect)();
  expect(await again.profile.language()).toBe('fil');
});

test('version 3 upgrade removes downloaded maps and keeps rider data', async () => {
  const original = await getDatabase();
  await original.profile.save('fil');
  await original.savedPlaces.save(places[1].id);
  db.exec(
    undoV5 +
      "CREATE TABLE map_regions (id TEXT PRIMARY KEY,bytes INTEGER,saved_at INTEGER,geojson TEXT); INSERT INTO map_regions VALUES ('cebu',2,1,'{}'); PRAGMA user_version=3",
  );
  db.close();
  const next = await createDatabaseService(connect)();
  expect(
    db.prepare("SELECT name FROM sqlite_master WHERE name='map_regions'").get(),
  ).toBeUndefined();
  expect(await next.profile.language()).toBe('fil');
  expect(await next.savedPlaces.list()).toEqual([places[1]]);
});

test('custom pins survive restart and are pruned only after the last reference', async () => {
  const original = await getDatabase();
  const pin = {
    id: 'pin:cebu',
    name: "Rider's stop",
    area: '10.3100, 123.9000',
    latitude: 10.31,
    longitude: 123.9,
  };
  await original.savedPlaces.save(pin);
  await original.history.add({
    place: pin,
    alarm: defaults,
    status: 'Completed',
    endedAt: 42,
  });
  db.close();
  const next = await createDatabaseService(connect)();
  expect(await next.savedPlaces.list()).toEqual([pin]);
  expect(await next.destinations.search("Rider's")).toEqual([pin]);
  await next.savedPlaces.remove(pin.id);
  expect(await next.destinations.list()).toEqual(places);
  expect((await next.history.list())[0].place).toEqual(pin);
  await next.history.clear();
  expect(
    db.prepare('SELECT id FROM destinations WHERE id=?').get(pin.id),
  ).toBeUndefined();
  await next.history.add({
    place: pin,
    alarm: defaults,
    status: 'Cancelled',
    endedAt: 43,
  });
  expect((await next.history.list())[0].place).toEqual(pin);
});

test('shortcut reassignment and individual deletion preserve other saved places and same-time trips', async () => {
  const repo = await getDatabase();
  const alarm = { ...defaults, radius: 750, sound: 'pulse' };
  await repo.settings.update(true, alarm);
  await repo.savedPlaces.edit(undefined, {
    ...places[0],
    icon: 'Star',
    shortcut: 'Home',
  });
  await repo.savedPlaces.edit(undefined, {
    ...places[1],
    icon: 'Heart',
    shortcut: 'Home',
  });
  const trip = { place: places[0], alarm, status: 'Completed', endedAt: 1 };
  const first = await repo.history.add(trip);
  const second = await repo.history.add(trip);
  await repo.history.remove(first);
  db.close();
  const next = await createDatabaseService(connect)();
  expect(await next.history.list()).toEqual([{ ...trip, id: second }]);
  expect((await next.settings.read()).defaults).toEqual(alarm);
  const saved = await next.savedPlaces.list();
  expect(saved).toHaveLength(2);
  expect(saved.filter(p => p.shortcut)).toEqual([
    { ...places[1], icon: 'Heart', shortcut: 'Home' },
  ]);
});
