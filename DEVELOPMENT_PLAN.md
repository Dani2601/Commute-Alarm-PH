# ParaPo development plan

Phase 5 uses [online maps](docs/guides/maps.md) with local destination search, pins, alarm rings and one-time location lookup. GPS alarms work offline. Phase 4 adds [native trip alerts](docs/guides/location.md), recovery and bilingual onboarding. Bookmarks, preferences and completed or cancelled trips persist in SQLite. Recent searches remain in memory. Native storage retains the active destination and alarm, without GPS traces. Physical device validation remains open.

1. Set up React Native CLI, strict TypeScript, navigation, Redux Toolkit, safe areas, Lucide, SVG and bundled Poppins. Preview the home, destination, configuration, trip, arrival, saved, history and settings screens. Verify with type checks, lint, tests and simulator review.
2. Add SQLite migrations, typed repositories, licensed destination seeds and private local storage. Keep detailed GPS logs off by default. Test migration and restart recovery.
3. Use Android LocationManager and Swift Core Location for permission checks and foreground fixes. Validate Haversine distances, stale fixes, duplicate prevention and teardown using simulator locations.
4. Add background monitoring, adaptive sampling, native notifications and trip recovery. Complete onboarding and permission recovery, localization, accessibility and appearance. Replace all demo actions before release.
5. Add MapLibre Native, online tiles from OpenFreeMap and attribution. Verify tile-free arrival alarms.
   - Phase 5.5 supports local search across the Philippines, custom pins and geographic previews.
   - Phase 5.6 adds trip readiness, custom alarm distances and tones, editable shortcuts and bookmarks, and single-trip deletion.
6. Validate on physical Android and iOS devices with locked screens, poor signal, low power, denied permissions, fast travel and offline journeys lasting 1–12 hours.
   - Phase 6.1 checks GPS freshness, ordering and accuracy during signal loss and recovery.
   - Phase 6.2 checks screen-off tracking and recovery of a single pending arrival.
   - Phase 6.3 checks travel without connectivity and network loss during a trip. Follow the [device checks](docs/guides/location.md#background-and-recovery-checks).
   - Phase 6.4 adjusts distant sampling for low power while preserving close-range updates.
   - Phase 6.5 handles interrupted watches and permission changes during live trips.
   - Phase 6.6 speeds up sampling on fast approaches and checks abrupt GPS jumps.
   - Phase 6.7 provides [development diagnostics and simulated approaches](docs/guides/field-testing.md). Physical-device validation and extended trips remain open.
7. Review privacy and permissions, configure signing, icons and launch screens, and test release builds.

OS scheduling can delay location updates. Silent mode and notification restrictions can suppress alerts. Never promise tracking after force-stop or power loss. Keep the first release free, local and account-free.
