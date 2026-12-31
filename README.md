# ParaPo

**Never miss your stop.** ParaPo is an offline GPS commute alarm for Android and iOS. Choose a stop and how close you want to be when the alarm sounds. GPS alarms work offline. Viewing the map requires internet access. No account or map API key is required.

| Home | Pick on map | Alarm setup |
| --- | --- | --- |
| ![Home with quick destinations](docs/home-ios.png) | ![Ayala Center Cebu with a destination pin](docs/picker-android.png) | ![A 500 m alarm radius around Ayala MRT Station](docs/alarm-android.png) |

Home is shown on iOS. The other screenshots are from Android. Some earlier alarm and preview screenshots show the previous map style.

## Run locally

Use Node.js 22.13 or later on the 22.x line or a compatible newer release. Run `npm ci` from the repository root, then prepare your target platform.

- **iOS** — On macOS, install Xcode and CocoaPods. Run `cd ios && pod install && cd ..`.
- **Android** — Configure a JDK and the Android SDK with API 37, Build Tools 37.0.0 and NDK 27.1.12297006. Set `ANDROID_HOME` to the SDK directory and add `platform-tools` to your `PATH`.

Start Metro with `npm start`. In another terminal, run `npm run ios` or `npm run android` with a simulator or emulator available.

On first launch, choose English or Filipino. You can change the language later in **Settings**. To explore the app without location or notification permissions, try a [trip preview](#preview-a-trip).

## Before a trip

**Trip readiness** on Home checks location services, precise location access, notification permission, battery level and live tracking status. Tap the card for settings guidance. It does not request permissions or start GPS tracking. The status refreshes when you return to Home and every 30 seconds while active. An enabled GPS setting does not guarantee a good signal.

## Set a commute alarm

1. Tap **Set commute alarm** on Home. Search for **Makati** and choose **Ayala MRT Station**, or open **Pick on map**, select a pin and tap **Use destination**.
2. Choose **500 m** to see the alert area around the station. Or enter a **Custom** radius from 50 to 2,000 whole meters. Tap **Alarm sound** to choose System default, Chime or Pulse. The play button samples the sound. Adjust **Vibration** and **Repeat alarm** for this trip.
3. Choose **Preview trip** to rehearse the arrival actions or **Start live trip** to use GPS.

Search covers eight sample Philippine destinations and your bookmarked pins. It matches part of a landmark, city or area after a 250 ms pause. Try **mAkAt** for Makati City or **Cubao** for Araneta City. Verify the sample coordinates before traveling.

In **Pick on map**, search for a city, municipality or barangay. Local search also covers selected streets and places such as schools, restaurants, malls and hospitals. Tap a result to check the pin. Street results point to one location along the road. The blue **Show my location** button requests one GPS reading and centers the map without changing your destination.

To set your own stop, open **Pick on map**. Zoom into your area and tap the map. Check the pin, adjust it by tapping again and give it a name. **Use destination** opens alarm setup. **Save place** also makes the pin available in search and Saved Places after a restart. The picker accepts points inside the Philippine map frame, including water. Check the location before starting a trip.

## Preview a trip

| Trip preview | Arrival preview |
| --- | --- |
| ![Simulated trip with 1.75 km remaining](docs/trip-android.png) | ![Arrival at Ayala MRT Station with a closer reminder available](docs/arrival-android.png) |

The preview shows a simulated rider approaching your stop on the online map. The dot moves in a straight line until it reaches the alert radius. It uses no GPS and sounds no alarm.

1. Tap **Pause**, then **Resume**. Choose **Preview arrival** to see the arrival options.
2. Tap **Remind Me Closer** to halve the radius from 500 m to 250 m. The minimum is 50 m.
3. Preview arrival again and tap **I'm Here** to record a completed trip. **End preview** records a cancellation.

## Live trips and arrival alerts

Allow precise location and notifications when prompted. If access is blocked, choose **Open settings**, grant access and tap **Retry**.

The blue dot shows your latest valid GPS position. Distance is measured in a straight line to the stop. The dashed ring marks the alert radius. GPS monitoring works even if the map cannot load.

- **Pause** stops GPS updates until you resume. **End trip** records a cancellation.
- **Repeat alarm** requests one additional notification after 30 seconds if the alarm is still active.
- Reopen ParaPo to return to an active trip or a pending arrival. For an interrupted trip, choose **Resume trip** or **End trip**.

Weak GPS and power restrictions can delay alerts. Silent mode, Focus and notification settings can suppress sound. Force-stopping the app stops tracking. See the [live alerts guide](docs/guides/location.md) for platform behavior and GPS simulation.

Development builds include [Trip diagnostics and field testing](docs/guides/field-testing.md) below the live trip and arrival controls. Shared reports exclude coordinates and stop names.

## Settings and maps

| Settings | Dark mode |
| --- | --- |
| ![Language, appearance and alarm defaults](docs/settings-android.png) | ![Online map and alarm radius at Bonifacio High Street](docs/dark-mode-android.png) |

Open **Settings** to choose a language, switch themes or change the default radius, alarm sound, vibration and repeat options for new alarms.

Maps load from [OpenFreeMap](https://openfreemap.org/) using [OpenMapTiles](https://openmaptiles.org/) and © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Tile requests reveal the viewed area to the provider. Search and GPS alarms work without internet. If the map fails, select a stop from the list or reconnect and tap **Try again**. See the [map guide](docs/guides/maps.md) for search coverage and data licensing.

## Saved places and trip history

- **Saved Places** lists destinations you bookmark on the alarm screen. Tap the bookmark again to remove a place. Tap **Edit** next to Quick destinations to customize Home, Work or School. In Saved Places, open the three-dot menu and choose **Edit** to change the name, location, icon or shortcut. Choose **None** to clear the assignment and restore the example.
- **Recent searches** lists destinations selected from search. Tap **Clear** to reset the list. It also resets when the app reloads.
- **Trip History** includes preview and live trips. Filter by status or choose **Repeat trip** to reopen the original alarm settings. Use the trash icon to delete a single trip after confirmation. Confirm **Clear trip history** to delete completed and cancelled trips while keeping bookmarks and settings.

[SQLite](docs/guides/database.md) stores bookmarks, preferences and trip history on this device. Trip recovery keeps the active destination and alarm settings without saving a GPS trail.

## Structure

ParaPo uses React Native CLI, TypeScript, NativeWind 4 and Tailwind CSS 3. Use `className` for styling and keep shared tokens in `tailwind.config.js`. The shared `Page` component applies the selected palette. See the [styling guide](AGENTS.md#styling-with-nativewind).

- `App.tsx` mounts the store and safe-area provider.
- `src/navigation` defines tab and stack routes and parameters.
- `src/features` contains the screens for onboarding, search, alarms, trips, saved places, history and settings.
- `src/components` contains shared controls and the SVG jeepney.
- `src/theme` defines typography and colors. Both platforms use the Poppins files in `android/app/src/main/assets/fonts`.
- `src/commute.ts` defines sample destinations and shared commute types.
- `src/location` connects the trip monitor to native location services.
- `src/maps` contains MapLibre components, geometry and the local search index.
- `src/database` handles SQLite initialization, migrations and repositories.
- `src/store` restores local data, coordinates writes and holds session state.

After native dependency changes, reinstall dependencies, update iOS pods and rebuild the app. Restart Metro with `npm start -- --reset-cache` after styling configuration changes.

## Checks

The [ParaPo checks workflow](.github/workflows/checks.yml) runs on pull requests and pushes to `main`. Run the same checks locally from the repository root.

```sh
npm ci
npm run lint
npm run typecheck
npm run test:ci
```

Jest and React Native Testing Library cover preview and live trip flows. Run `npm test -- __tests__/App.test.tsx` for the app suite or open `coverage/index.html` after the full run. See the [testing guide](docs/guides/testing.md) for device checks and CI results.

Read the [development workflow](AGENTS.md#development-workflow) and [pull request format](docs/reference/merge-request-format.md) before contributing. The [roadmap](DEVELOPMENT_PLAN.md) and [module checklist](TASKS.md) track upcoming work.
