# SQLite foundation

ParaPo opens the app-local `parapo.sqlite` database at startup. Only the sample catalog and default preferences are initialized. Search reads from this catalog. Bookmarks, settings and live and preview trip outcomes persist across launches. Search recents are session-only. Native trip recovery uses private Android SharedPreferences or iOS UserDefaults for the destination, alarm and arrival flag. No GPS samples are persisted. Home, Work and School use example destinations until a saved place is assigned.

Version 5 adds sound choices to settings and trip history, plus icons and unique shortcut assignments to saved places. Edited names use separate pins so historical stops and catalog names stay unchanged. Individual deletion uses the trip row ID.

Version 3 added optional map storage. Version 4 drops only the obsolete `map_regions` table. SQLite may reuse freed space later.

Version 2 adds a nullable settings.language field. A missing choice opens onboarding. Saving en or fil completes onboarding and preserves the other settings.

## Destination search

The initial list, clearing the field and opening the map picker use the full local catalog. Search resolves recent selections by ID and omits missing rows. The picker requests online tiles. GPS requires a tap on **Show my location**.

For nonempty input the screen waits 250 ms after typing, ignores superseded reads and offers retry on failure. The repository binds the trimmed query to SQLite `instr` over the landmark name and area. This supports literal substring matches including punctuation. Cities are stored in the area field. SQLite’s built-in `lower` handles ASCII case folding for this sample catalog. Revisit Unicode matching and indexing before expanding the dataset.

## Sample coordinates

The following links identify the reference points used for the eight sample landmarks in `src/commute.ts`. These are approximate latitude and longitude values in decimal degrees, rounded to at most five decimal places. They represent landmarks, not verified entrances or boarding positions. Verify accuracy and source licensing before distributing a production catalog.

- [SM Mall of Asia](https://en.wikipedia.org/wiki/SM_Mall_of_Asia)
- [Ayala MRT Station](https://en.wikipedia.org/wiki/Ayala_station)
- [UP Diliman](https://en.wikipedia.org/wiki/University_of_the_Philippines_Diliman)
- [Rizal Park](https://en.wikipedia.org/wiki/Rizal_Park)
- [Araneta City](https://en.wikipedia.org/wiki/Araneta_City)
- [Bonifacio High Street](https://en.wikipedia.org/wiki/Bonifacio_High_Street)
- [Katipunan Station](https://en.wikipedia.org/wiki/Katipunan_station)
- [Manila Cathedral](https://en.wikipedia.org/wiki/Manila_Cathedral)

## Access and lifecycle

After pulling this branch, run `npm ci`, run `cd ios && pod install && cd ..` for iOS, and rebuild the native app. A JavaScript refresh alone cannot add OP-SQLite to an older build.

- `StorageGate` waits for settings, bookmarks and trip history before mounting navigation. A failed read offers retry without replacing existing data. Concurrent calls to `getDatabase()` share initialization.
- `src/store/persistence.ts` queues changes per store and updates Redux after SQLite succeeds. Settings changes merge with the last successful values. Failures show an alert and leave the previous values in place. A failed trip save stays on the current screen for retry.
- **End preview** or **End trip** records a cancellation and **I'm Here** records a completion. Each retains the starting alarm even after a closer reminder. Back navigation leaves the trip without a history entry. **Clear trip history** removes all records after confirmation, regardless of the active filter.
- The file lives in the Android app database directory or the iOS app Library directory. No external storage permissions are required. There is no application-level encryption. Do not store raw GPS traces.
- The database contains `destinations`, `saved_places`, `settings` and `trip_history`. Stable destination IDs are independent of display names. Alarm radii use meters. Timestamps use Unix milliseconds. Each trip stores its original alarm values.
- Use `destinations.list()`, `destinations.search(query)`, `savedPlaces.list/save/edit/remove`, `settings.read/update` and `history.list/add/remove/clear` through the service. Keep SQL out of screens and Redux reducers.

## Migrations

Schema version 1 initializes the eight destinations, light mode, a 500 m radius, vibration on and repeat off. Bookmarks and history start empty. Foreign keys are enabled for each connection. All pending migrations and `PRAGMA user_version` changes run in one transaction.

Append migrations in `src/database/migrations.ts` and preserve earlier versions. For a catalog change, include an explicit upgrade for existing installations and keep destination IDs stable. Never drop user data to recover from a migration error. A newer schema is rejected without downgrading. Add upgrade and restart tests to [the database suite](../../__tests__/database.test.js).

## Smoke check

On a fresh simulator installation, launch twice and inspect the database after each launch. Run these read-only checks in SQLite against the app database.

```sql
PRAGMA user_version;
PRAGMA integrity_check;
PRAGMA foreign_key_check;
SELECT count(*) FROM destinations;
SELECT count(*) FROM settings;
SELECT count(*) FROM saved_places;
SELECT count(*) FROM trip_history;
```

Expect version 5, integrity result `ok`, no foreign key violations and row counts of 8, 1, 0 and 0 respectively.

## Custom map stops

The existing destinations table stores custom stop names, coordinates and IDs beginning with `pin:`. Browsing creates no row. A bookmark or trip record retains its destination in the same transaction. The catalog shows custom stops only while bookmarked. Deleting a bookmark or clearing history also removes custom destinations with no remaining references. A history entry retains its original destination even when the bookmark is removed.
