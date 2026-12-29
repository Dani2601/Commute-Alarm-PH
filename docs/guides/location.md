# Foreground location

Rebuild the native app after switching to this branch. Select **Set commute alarm**, choose **Ayala MRT Station**, select **500 m** and tap **Start live trip**. Continue to the system prompt and allow precise location while using the app. Preview works without permission.

Keep the Live trip screen open. Android uses the GPS provider and requests updates about every two seconds. iOS uses Core Location at best accuracy. Timing depends on the OS. Pause, leaving the screen and backgrounding stop the watch. Returning to a running trip checks permission again. Use **Open settings** to restore precise access or enable location services and **Retry** to reconnect.

Distances are straight-line Haversine measurements to sample coordinates. The map is illustrative. Do not rely on sample coordinates for travel. ParaPo shows a visual arrival message only. There is no audio, vibration, lock-screen alert or background tracking.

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
