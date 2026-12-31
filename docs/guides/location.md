# Live trip alerts

Rebuild the app after native changes. Choose **Set commute alarm**, select **Ayala MRT Station** and **500 m**, then **Start live trip**. Allow precise location while using the app and allow notifications. If either is unavailable, use **Open settings** and **Retry**. Preview works without GPS or notification access.

## Native lifecycle

Android starts a location foreground service from the visible app and displays a persistent notification. iOS starts Core Location with the background location capability and a visible indicator. Each platform validates fixes, computes Haversine distance and posts local notifications independently of JavaScript. The screen can be locked. Power restrictions or loss of signal may delay an alert. Force-stop, process termination, a reboot or power loss can stop monitoring.

Pause, leaving the trip, arrival and cancellation stop GPS. On reopening, an active service returns to Live trip. An interrupted or paused session offers **Resume trip** or **End trip**. A pending arrival opens the arrival screen. The snapshot contains the selected destination and alarm settings, including the original radius for history. It is cleared on exit.

System notifications use the selected sound. Chime and Pulse are bundled alerts. The system default preview on iOS is a sample and may differ from the actual notification. Android uses separate channels per sound and vibration combination. User channel overrides apply. Previewing a sound does not arm an alarm. Test playback separately from notification delivery, including a locked device. The Home readiness check reads permission and service state without requesting a fix. It cannot detect every per-channel or Focus restriction. On iOS the vibration switch requests foreground haptic feedback. iOS controls background notification haptics in system settings. **Repeat alarm** requests one additional notification after 30 seconds unless the trip is dismissed or replaced. Android repeat depends on the process staying alive. Silent mode, Do Not Disturb, Focus and channel settings apply.

## Signal and power

Android targets 120, 60, 15 and 5 seconds as distance to the alert boundary drops through 20 km, 5 km and 1 km. Within 250 m or with a weak fix it targets 2 seconds. iOS uses displacement filters of 120, 60 and 15 m and best accuracy close to the stop. Higher speeds shorten sampling. Low power can increase the spacing of distant readings. These targets depend on the OS.

The [online map](maps.md) uses OpenFreeMap tiles and the catalog contains sample coordinates. The map is optional for live tracking. Verify the destination before travel.

- Ignore out-of-order fixes, readings at least 15 seconds old and timestamps more than one second ahead. Hide the distance when a reading expires.
- Require valid coordinates and positive accuracy within both 100 m and half the selected radius. Poor readings show a weak signal message.
- Trigger once when distance plus reported horizontal accuracy fits inside the radius. This conservative rule can delay arrival near the edge.
- **Remind Me Closer** starts a new watch at half the radius, down to 50 m. **I'm Here** and **End trip** save the outcome, destination and original alarm settings locally. Back leaves without recording an outcome. The app stores no GPS samples or route.

## Simulate a journey

Use a disposable Android emulator or iOS simulator. The script runs on your development machine and changes the virtual device's location for all apps. It is separate from the app bundle. Use `adb devices` or `xcrun simctl list devices booted` to find the target. Make adb available on PATH or set ANDROID_HOME.

Run one step at a time. Start with **far** before granting access. Expect about 1.3 km. Pause, set **near** and check that the trip stays paused. Resume for the 500 m alert. Choose **Remind Me Closer** and expect about 367 m remaining with a 250 m radius. Set **closer**, confirm **I'm Here**, then check Trip History for the original 500 m radius.

```sh
node scripts/simulate-gps.mjs android emulator-5554 far
node scripts/simulate-gps.mjs android emulator-5554 near
node scripts/simulate-gps.mjs android emulator-5554 closer
```

On iOS set UDID to the booted simulator identifier and use the same sequence.

```sh
node scripts/simulate-gps.mjs ios "$UDID" far
node scripts/simulate-gps.mjs ios "$UDID" near
node scripts/simulate-gps.mjs ios "$UDID" closer
xcrun simctl location "$UDID" clear
```

Also test denied permission, approximate access, location services off and foreground recovery. Use physical devices for genuine signal loss and moving commutes.


## Background and recovery checks

1. Start far away, send ParaPo to the background, then set **near**. Check for a single arrival notification and verify tracking stops. Return to ParaPo, ask for a closer reminder and set **closer**.
2. Start another trip, interrupt the process, reopen and verify that GPS stays off until explicit resume. End the trip and verify that reopening does not recover it.
3. Test alerts denied, approximate location, signal loss, battery saver, screen lock and both themes. Verify silent mode and Do Not Disturb on real phones. Check Android notification channels and iOS notification settings separately.
