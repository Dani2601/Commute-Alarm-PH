# Phase 6.7 field testing

Use a development build to inspect a trip. A release build is better for measuring typical battery use because Metro and debugging tools add overhead. Keep an independent reminder during test trips.

## Install on a phone

Follow the [project setup](../../README.md) first. Start Metro with `npm start` in the repository root and leave it running.

- **Android** — Enable USB debugging, connect the phone, approve the computer and check `adb devices`. With only the test phone connected, run `adb reverse tcp:8081 tcp:8081` and `npm run android`.
- **iPhone** — Open `ios/ParaPo.xcworkspace` in Xcode. Select the ParaPo target, choose your signing team and a unique bundle identifier if required, and select the connected phone. Enable Developer Mode if prompted. Run the Debug configuration with Metro reachable.

Open the app and let it finish loading before disconnecting. A development build may need Metro again on restart. For an Android offline cold start, use `cd android && ./gradlew :app:assembleRelease` and install the resulting APK on a test phone. This local build uses the project's debug signing key. It excludes diagnostics.

## Check a trip

1. As a passenger, choose a known stop, verify the pin and select 500 m. Turn off repeat for the first run. Allow precise location and notifications.
2. Start a **live trip**. Expand **Trip diagnostics** below the trip controls. Check that tracking says Running and wait for a GPS reading. A dash means a value is unavailable. Speed comes from the provider. GPS gap measures the time between accepted readings seen by the app.
3. Collapse the panel, lock the screen, and travel normally. On separate trips try losing data service, low power, a faster route and a weak-signal area. Use the [device matrix](location.md#phase-6-device-checks).
4. Record whether the alert appeared, sounded and vibrated, and whether it was early, on time, late or missed. Note any Focus, channel or battery restrictions. The arrival count measures detection by the app. It cannot confirm that a sound played.
5. On **Within range**, open **Trip diagnostics** and choose **Share report** before acknowledging or requesting a closer reminder. Save the text privately using the system share sheet. If the alarm never fires, share from Live trip before ending. Paste the report with your observations for review.
6. Confirm tracking stops and check trip history. For longer tests, record the starting and ending battery percentage without charging. Compare similar journeys of 1, 4 and 12 hours where practical.

The panel only reads the existing watch. Coordinates are visible when expanded on Live trip. Avoid sharing screenshots containing location information. The JSON report omits coordinates, stop names, device identifiers and absolute timestamps. It includes OS version and available trip metrics. Battery change covers the whole phone up to the time of sharing. A negative drop indicates a net gain. Elapsed time includes pauses. Reports cover one live leg and reset for a closer reminder or a new session. After a process restart, earlier readings are unavailable. Background suspension can delay the app's observation of a native alert.

## Reproduce a simulated approach

Use a disposable Android emulator or iOS simulator. The script changes the virtual location for all apps. Start a live trip to Ayala MRT Station with a 500 m radius. Run one command per trip with your virtual device's serial. Each route crosses the alarm boundary after about 15 seconds and finishes after about 33 seconds. The OS controls the actual reading times.

```sh
node scripts/simulate-gps.mjs android emulator-5554 walk
node scripts/simulate-gps.mjs android emulator-5554 bus
node scripts/simulate-gps.mjs android emulator-5554 mrt
```

The profiles target 5.4, 36 and 90 km/h on a straight synthetic approach. For iOS substitute `ios "$UDID"` for `android emulator-5554` and finish with `xcrun simctl location "$UDID" clear`. iOS may omit speed. Use a fresh trip outside the radius for each profile. Clear the simulated location or discard the emulator after testing.

## Local verification record

The initial Phase 6.7 checks used a disposable Medium Phone API 37.0 Android emulator, simulated locations and the Ayala MRT Station sample stop. No physical phone was connected for these tests.

| Check | Observation |
| --- | --- |
| Offline walking and bus | The live panel showed 5 km/h and 36 km/h respectively. Both runs posted an arrival notification without an active network. |
| MRT approach, screen asleep | Android showed notification 411 with no default network. Tracking stopped and the arrival panel reported one detection. The first emulator route moved coordinates but reported zero speed. The script now also sends velocity in knots. |
| Low-power MRT retry | With the development app loaded first, the panel showed 90 km/h, a 1.0 s GPS gap and a simulated battery change from 82% to 15%. These injected values measure display behavior only. |
| Restart with a pending arrival | A development build launched offline could not finish loading. Reconnecting to Metro and restarting restored the pending arrival. |
| Automated checks | 89 Jest tests passed across 9 suites. Mocked sharing verified that the report excludes the sample coordinates and stop name. |
| Packaging | Android debug and release builds and the iOS simulator build succeeded. Neither diagnostics module was in the Android release source map. |

Remaining checks include physical GPS and battery use, audible and vibration alerts, native share targets, iOS device interactions, and 1–12 hour journeys.
