const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
const { places, defaults } = require('../src/commute');
const { createDatabaseService } = require('../src/database/service');

let dir, file, db, connect, getDatabase;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'parapo-'));
  file = join(dir, 'test.sqlite');
  connect = jest.fn(() => {
    db = new DatabaseSync(file, { enableForeignKeyConstraints: false });
    const execute = async (sql, params = []) => ({
      rows: db.prepare(sql).all(...params),
    });
    return {
      execute,
      close: () => {
        db.close();
        db = undefined;
      },
      transaction: async work => {
        db.exec('BEGIN');
        try {
          await work(execute);
          db.exec('COMMIT');
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
      },
    };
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
  expect(db.prepare('PRAGMA user_version').get().user_version).toBe(1);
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
  expect(await next.history.list()).toEqual([cancelled, trip]);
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
