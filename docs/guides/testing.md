# Testing ParaPo

Run commands from the repository root with Node 22.13+ on the 22.x line and npm. Use `npm ci` for a clean checkout. Jest runs the JavaScript tests without Metro, an emulator or location access.

## Local checks

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check source and tests with ESLint |
| `npm run typecheck` | Check the app and tests with strict TypeScript |
| `npm test -- --watchman=false --runInBand` | Run the suite without generating reports |
| `npm test -- --runInBand __tests__/App.test.tsx` | Run the UI tests only |
| `npm run test:ci` | Run Jest in CI mode and write coverage reports |

Open `coverage/index.html` to inspect lines and branches. Use `coverage/lcov.info` or `coverage/coverage-summary.json` for tooling. These generated files are ignored by Git. Coverage measures execution of `App.tsx` and TypeScript sources under `src/`. It excludes native code and declaration files. There is no minimum coverage gate.

## Database checks

Run `npm test -- --watchman=false --runInBand __tests__/database.test.js` to test the [SQLite foundation](database.md) against temporary files with Node’s built-in SQLite engine. Node 22 may print an experimental API warning. These tests exercise real SQL and reopen files. They do not load the mobile driver. Rebuild the native apps after changing that driver.

## What to test

- Use [preview.test.ts](../../__tests__/preview.test.ts) for session state, defaults and distance formatting. Give every stateful test its own store.
- Use [App.test.tsx](../../__tests__/App.test.tsx) for screen behavior with React Native Testing Library. Keep real navigation and Redux providers. Select buttons by role and accessible name, fields by label and content by visible text. Await rendering and interactions. Avoid calling component props directly.
- Cover successful and unsuccessful paths. For a regression, reproduce the bug with a failing assertion and keep that test after the fix. Check observable outcomes, including what must stay unchanged after cancellation.
- The current flows cover search and empty results, saved places, defaults, dark mode, pausing and resuming, closer reminders, cancellation and completed trip history. Preview simulates arrival. Test [background alerts](location.md) separately using emulator locations.

## Pull requests

[ParaPo checks](../../.github/workflows/checks.yml) runs on pull requests, pushes to main and manual dispatch. One Linux job installs locked dependencies, runs lint, checks types and runs Jest with coverage. A failed command stops later checks. If Jest writes a coverage summary, the job displays it in the Actions run summary. No external coverage service or secrets are required.

For a failure, inspect the first failed step, repeat its exact command locally and rerun all checks after fixing it. Record local and hosted results separately in the [PR description](../reference/merge-request-format.md). Mark skipped steps explicitly. Branch protection is separate from this workflow.

## Device testing

Use a simulator or emulator to review actual layout, safe areas, text scaling and both themes. Follow the [online map checks](maps.md), check the catalog pin picker, clear recent searches and remove all bookmarks to review the empty state. Try a closer reminder and confirm that Repeat trip restores the starting radius. Check that End preview appears under Cancelled. Try a mixed-case partial search such as `mAkAt`, a missing term and Clear search. Jest uses an isolated in-memory SQLite database for screen tests and real repository queries. The injected loader covers pending, failed and out-of-order reads. Fake timers control the search debounce and navigation callbacks.

On a fresh install, confirm saved places and history start empty. Save a destination, change the theme and default alarm, complete a preview with a closer reminder, and cancel a second preview. Restart the app. Verify bookmarks, preferences, both filters and the original alarm on Repeat trip. Clear history after confirmation and verify the settings and bookmarks remain. Remove a bookmark and restart again to check that it stays removed.

Add Maestro flows when device-level journeys stabilize. Once location services exist, test native tracking separately on physical Android and iOS devices with locked screens, weak GPS, battery saver and offline travel. Jest cannot establish alarm delivery or battery reliability.

## Native sampling checks

These small host tests exercise the production Kotlin and Swift policies with simulated speed, low power, an isolated GPS jump and a confirmed relocation. Run from the repository root. The Android test uses the compiled release classes and a JDK. The Swift test requires the Swift toolchain.

```sh
(cd android && ./gradlew :app:compileReleaseKotlin)
java -cp android/app/build/tmp/kotlin-classes/release test/sampling/CheckSampling.java
swiftc ios/ParaPo/TripSampling.swift test/sampling/main.swift -o /tmp/parapo-sampling
/tmp/parapo-sampling
```

Use the [device checks](location.md#phase-6-device-checks) to verify actual location delivery, power behavior and permissions.
