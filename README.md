# ParaPo

Never miss your stop.

React Native CLI · Android and iOS · TypeScript · NativeWind

The [SQLite foundation](docs/guides/database.md) initializes eight sample Philippine destinations and default settings on the device. Destination search reads SQLite offline. Bookmarks, theme, alarm defaults and trip history persist in SQLite on this device. Recent searches reset on reload. Live trips use native background location and local notifications. Power restrictions, silent mode and device settings can delay or silence alerts. Force-stopping ParaPo stops tracking.

[Home (iOS)](docs/home-ios.png) · [Alarm setup (Android)](docs/alarm-android.png) · [Trip preview (Android)](docs/trip-android.png) · [Arrival preview (Android)](docs/arrival-android.png)

## Try the flow

Choose English or Filipino on first launch. You can change languages in Settings. Select **Set commute alarm**, search for Makati, choose Ayala MRT Station and pick a radius. Choose **Start live trip** and allow precise location and notifications for [live alerts](docs/guides/location.md). Open ParaPo after an interruption to resume or end the trip. MapLibre displays the sample destinations and their alarm radii using a bundled [Metro Manila map](docs/guides/maps.md). Under **Settings → Offline maps**, download neighborhood streets or delete them to free space. **End trip** records a cancellation. Use **Preview trip** and **Preview arrival** to explore the arrival actions. **I'm Here** records a completed trip. **End preview** records a cancellation. Filter Trip History by status or use **Repeat trip** to reopen the original alarm settings. **Remind Me Closer** halves the current radius down to 50 m.

Try **mAkAt** for Makati City or **Cubao** for Araneta City. Search matches part of a landmark, city or area after a 250 ms pause. **Pick on map** displays catalog pins. Select a pin and tap **Use destination**. Selecting a destination from search adds it to recent searches. **Clear** resets that list. Home, Work and School open fixed examples independent of saved bookmarks. Use the bookmark on the alarm screen to save or remove a place. Trip preview and arrival preview use simulated illustrations. Trip preview uses a dark background in both themes. Use Settings to change the theme and default alarm controls. Restart to verify your changes. **Clear trip history** asks for confirmation and removes all completed and cancelled trips while keeping bookmarks and settings.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See the [data sources and changes](map-regions/README.md).

## Local development

Use Node 22.13+ on the 22.x line or a compatible newer Node release, npm and the native build tools for the target platform.

1. Run `npm ci`.
2. For iOS, install Xcode and CocoaPods and run `cd ios && pod install && cd ..`.
3. For Android, configure a JDK and Android SDK including API 37, build tools 37.0.0 and NDK 27.1.12297006. Set ANDROID_HOME to the SDK directory and add platform-tools to PATH.
4. Start Metro with `npm start`. In a second terminal run `npm run ios` or `npm run android` with an available simulator or emulator.

## Automated testing

Run `npm run lint`, `npm run typecheck` and `npm run test:ci` to reproduce the pull request checks. Jest and React Native Testing Library cover the preview and live flows. Open `coverage/index.html` for the local report. The [testing guide](docs/guides/testing.md) explains how to run individual tests and read the GitHub Actions summary.

See the [development workflow](AGENTS.md#development-workflow) before making changes. Use the [pull request format](docs/reference/merge-request-format.md) when preparing a review.

## Styling

Use NativeWind 4 with Tailwind CSS 3. Write utilities in `className` and keep shared tokens in `tailwind.config.js`. The shared `Page` component applies the selected light or dark palette from `src/theme/index.ts`. See [AGENTS.md](AGENTS.md#styling-with-nativewind) for conventions.

After pulling the NativeWind migration, run `npm ci`, update iOS pods and rebuild the native app for Reanimated and Worklets. Restart Metro with `npm start -- --reset-cache` if it was running before the configuration changed.

## Structure

- `App.tsx` mounts the store and safe-area provider.
- `src/navigation` defines the tab and stack routes and parameters.
- `src/features` contains the dashboard, search, alarm form, preview, saved places, history and settings.
- `src/components` contains shared controls and an original SVG jeepney.
- `src/theme` contains type and color tokens.
- `src/commute.ts` defines sample destinations and shared commute types.
- `src/database` handles SQLite initialization, migrations and repositories.
- `src/store` restores local data, coordinates writes and holds session state.
- `android/app/src/main/assets/fonts` contains Poppins files shared with the iOS Xcode target. See Poppins-LICENSE.txt.

See [the roadmap](DEVELOPMENT_PLAN.md) and [remaining modules](TASKS.md) for later implementation.
