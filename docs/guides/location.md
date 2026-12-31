# Live trip alerts

Rebuild the app after native changes. Choose **Set commute alarm**, select **Ayala MRT Station** and **500 m**, then **Start live trip**. Allow precise location while using the app and allow notifications. If either is unavailable, use **Open settings** and **Retry**. Preview works without GPS or notification access.

## Native lifecycle

Android starts a location foreground service from the visible app and displays a persistent notification. iOS starts Core Location with the background location capability and a visible indicator. Each platform validates fixes, computes Haversine distance and posts local notifications independently of JavaScript. The screen can be locked. Power restrictions or loss of signal may delay an alert. Force-stop, process termination, a reboot or power loss can stop monitoring.

Pause, leaving the trip, arrival and cancellation stop GPS. On reopening, an active service returns to Live trip. An interrupted or paused session offers **Resume trip** or **End trip**. A pending arrival opens the arrival screen. The snapshot contains the selected destination and alarm settings, including the original radius for history. It is cleared on exit.

System notifications use the selected sound. Chime and Pulse are bundled alerts. The system default preview on iOS is a sample and may differ from the actual notification. Android uses separate channels per sound and vibration combination. User channel overrides apply. Previewing a sound does not arm an alarm. Test playback separately from notification delivery, including a locked device. The Home readiness check reads permission and service state without requesting a fix. It cannot detect every per-channel or Focus restriction. On iOS the vibration switch requests foreground haptic feedback. iOS controls background notification haptics in system settings. **Repeat alarm** requests one additional notification after 30 seconds unless the trip is dismissed or replaced. Android repeat depends on the process staying alive. Silent mode, Do Not Disturb, Focus and channel settings apply.

## Signal and power

Android normally requests updates every 120, 60, 15, 5 or 2 seconds as the remaining distance to the alarm boundary falls through 20 km, 5 km, 1 km and 250 m. At 15 m/s or faster, it requests one-second updates within 300 m or 15 seconds of the boundary, whichever covers more distance. iOS uses displacement filters and requests all available fixes within 1 km or during the final 45 seconds of a fast approach. The OS controls delivery.

Both platforms consider reported speed and the change in distance after allowing for GPS uncertainty. At 20% battery or below, or in power saving mode, slow trips more than 1 km from the boundary use wider sampling intervals or displacement filters. Power saving does not relax the arrival criteria. Actual energy use needs measurement on phones.

A change in distance exceeding 85 m/s plus both accuracy estimates and a 20 m allowance needs a second consistent reading. The app shows weak signal while waiting. Only a fresh reading inside the radius can trigger arrival. A crossing entirely between readings can still be missed. The monitor keeps these distances in memory for one watch only.

If the native monitor stops while the app is away, returning to the trip clears the displayed distance and offers **Retry**. Specific permission errors take priority. Restore access in **Open settings** before retrying. Android also checks the selected arrival channel before delivery. iOS checks alert access on start and return to the foreground.

The [online map](maps.md) uses OpenFreeMap tiles and the catalog contains sample coordinates. The map is optional for live tracking. Verify the destination before travel.

- Ignore out-of-order fixes, readings at least 15 seconds old and timestamps more than one second ahead. Android checks elapsed time since boot, including sleep. iOS checks each fresh fix in a batch so a short pass through the radius can trigger an alert.
- The distance display expires after 15 seconds plus the requested sampling interval (up to 120 seconds). Waking the app checks that deadline immediately. The extra display time never extends arrival eligibility.
- Require valid coordinates and positive accuracy within both 100 m and half the selected radius. Poor readings show a weak signal message.
- Trigger once when distance plus reported horizontal accuracy fits inside the radius. This conservative rule can delay arrival near the edge.
- **Remind Me Closer** starts a new watch at half the radius, down to 50 m. **I'm Here** and **End trip** save the outcome, destination and original alarm settings locally. Back leaves without recording an outcome. The app stores no GPS samples or route.

## Simulate a journey

Use a disposable Android emulator or iOS simulator. The script runs on your development machine and changes the virtual device's location for all apps. It is separate from the app bundle. Use `adb devices` or `xcrun simctl list devices booted` to find the target. Make adb available on PATH or set ANDROID_HOME.

Run one step at a time. Start with **far** before granting access. If a simulated jump shows weak signal, repeat the same point after two seconds to confirm it. Expect about 1.3 km. Pause, set **near** and check that the trip stays paused. Resume for the 500 m alert. Choose **Remind Me Closer** and expect about 367 m remaining with a 250 m radius. Set **closer**, confirm **I'm Here**, then check Trip History for the original 500 m radius.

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

### Phase 6 device checks

Run on Android and iOS with repeat disabled. Record the OS, app build, power mode, elapsed time and outcome without storing a route.

| Scenario | Procedure | Expected result |
| --- | --- | --- |
| 6.1 Weak GPS | Begin outside the radius, lose signal, then return to open sky. | Weak or expired readings hide distance and cannot trigger arrival. A fresh accurate reading restores distance or triggers arrival. |
| 6.2 Screen lock | Lock the screen outside the radius, enter the radius, then reopen the app. | One notification, tracking stopped, one pending arrival. Acknowledge once and check for a single history entry. |
| 6.3 Offline travel | Start once with Wi-Fi and mobile data off and once with both disconnected mid-trip. Use a local destination. | GPS continues even if tiles fail. Confirm arrival without retrying the map and check history before reconnecting. |
| 6.4 Low power | Compare the same route under normal and low power, then pause and end separate trips. | Slower sampling far from the boundary, prompt updates near it and no watch after pause or exit. |
| 6.5 Interruptions | Disable GPS, precise access or notifications separately. Reopen, restore access and retry. | Clear recovery action, no duplicate watches, original alarm retained. |
| 6.6 Fast travel | Approach a 50 m stop at speed, then test an isolated jump followed by a return to the route. | Frequent updates near the boundary. A jump alone cannot trigger an alarm. |

Repeat with battery saver and on longer trips. Emulator fixes exercise the app flow but cannot establish real GPS quality, notification audibility or battery use.

### Android emulator screen-off check

Use a disposable emulator. Set **far**, start the 500 m Ayala MRT Station trip and wait for a distance reading. Substitute the emulator serial from `adb devices`. These commands disable connectivity for the entire emulator.

```sh
export ANDROID_SERIAL=emulator-5554
adb shell svc wifi disable
adb shell svc data disable
adb shell input keyevent 223
adb shell dumpsys connectivity | grep 'Active default network'
adb shell dumpsys power | grep mWakefulness
adb shell dumpsys activity services com.parapo | grep isForeground
```

Wait for no default network, an asleep screen and foreground notification 410. Move inside the radius and allow time for a GPS update.

```sh
node scripts/simulate-gps.mjs android "$ANDROID_SERIAL" near
sleep 6
node scripts/simulate-gps.mjs android "$ANDROID_SERIAL" near
adb shell dumpsys notification | grep 'NotificationRecord.*com.parapo.*id=411'
adb shell dumpsys activity services com.parapo | grep isForeground
adb shell input keyevent 224
adb shell wm dismiss-keyguard
```

Expect arrival notification 411 and no active tracking service. Verify **Within range**, try **Remind Me Closer**, set **closer** and confirm **I'm Here**. Check for one completed trip at 500 m before reconnecting. Discard the temporary emulator or restore its previous Wi-Fi and data settings.
