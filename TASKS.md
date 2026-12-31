# Module checklist

- [x] Phase 2.1 SQLite initialization, sample coordinates, migrations and typed repositories
- [x] Phase 2.2 Connect destination search to the local catalog
- [x] Phase 2.3 Save and remove bookmarks in SQLite
- [x] Phase 2.4 Persist theme and default alarm controls
- [x] Phase 2.5 Persist preview trip history, repeat trips and clear history

- [x] Phase 3.1 Explain and request foreground location permission
- [x] Phase 3.2 Read native Android and iOS location updates
- [x] Phase 3.3 Calculate Haversine distance
- [x] Phase 3.4 Display live straight-line distance
- [x] Phase 3.5 Detect arrival once and support closer reminders
- [x] Phase 3.6 Handle weak, stale and unavailable GPS
- [x] Phase 3.7 Add [developer simulation](docs/guides/location.md) and automated tests

- [x] Phase 4.1 Add onboarding and English/Filipino language selection
- [x] Phase 4.2 Explain GPS and notification permissions and offer recovery
- [x] Phase 4.3 Run Android foreground service and iOS background location
- [x] Phase 4.4 Adapt updates to proximity, speed, accuracy and power
- [x] Phase 4.5 Deliver native arrival notifications with optional repeat
- [x] Phase 4.6 Restore active or interrupted trips and pending arrivals

- [x] Phase 5.1 Integrate MapLibre Native for Android and iOS
- [x] Phase 5.2 Display [online map tiles](docs/guides/maps.md) with attribution
- [x] Phase 5.3 Search and bookmark stops or drop a custom pin
- [x] Phase 5.4 Show alarm rings, live GPS position and simulated previews
- [x] Phase 5.5 Support one-time location lookup and retry after map failure
- [x] Phase 5.6 Test arrival independently of map rendering

Phase 5.6 and remaining modules

- [ ] 01 Validate onboarding and accessibility on physical devices
- [x] 02 Dashboard GPS readiness, battery and trip status
- [ ] 03 Verify production landmark data
- [x] 04 Persistent alarm configuration, custom radius and sound tests
- [ ] 05 Validate geographic rendering on physical devices
- [ ] 06 Validate locked-screen tracking and interruption recovery on physical devices
- [ ] 07 Measure battery usage on extended trips
- [ ] 08 Verify release behavior when connectivity is lost during travel
- [x] 09 Saved place editing and custom icons
- [ ] 10 Validate notification delivery under device sound and power restrictions
- [x] 11 Delete individual trips
- [x] 12 Device readiness checks and recovery guidance
- [ ] 13 Review translations, units, privacy and data management

Phase 6 reliability

- [x] 6.1 Check fix freshness on wake and handle ordered native readings
- [x] 6.2 Reconcile a missed arrival against the active destination and radius
- [x] 6.3 Test GPS recovery and arrival with map rendering unavailable in Jest
- [x] 6.4 Adapt native sampling to low power and distance
- [x] 6.5 Detect interrupted watches and recheck location and alert permissions
- [x] 6.6 Refine fast approaches and confirm abrupt GPS jumps
- [x] 6.7 Add [development diagnostics, report sharing and simulated approaches](docs/guides/field-testing.md)
- [ ] 6.7 Run the [Phase 6 device checks](docs/guides/location.md#phase-6-device-checks) on physical Android and iOS phones, including extended offline trips
