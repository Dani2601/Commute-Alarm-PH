# ParaPo development plan

Phases 2.3–2.5 persist bookmarks, preferences and completed or cancelled previews in SQLite. Recent searches and in-progress previews remain in memory. No screen should imply a real alarm is set.

1. Set up React Native CLI, strict TypeScript, navigation, Redux Toolkit, safe areas, Lucide, SVG and bundled Poppins. Preview the home, destination, configuration, trip, arrival, saved, history and settings screens. Verify with type checks, lint, tests and simulator review.
2. Add SQLite migrations, typed repositories, licensed destination seeds and private local storage. Keep detailed GPS logs off by default. Test migration and restart recovery.
3. Add Kotlin foreground location service and Swift Core Location with native notifications, permission checks and persisted trip state. Validate adaptive sampling, Haversine distances, stale fixes, duplicate prevention and teardown using debug-only simulation.
4. Connect the UI, complete onboarding and permission recovery, localization, accessibility and appearance. Replace all demo actions before release.
5. Add MapLibre Native, licensed offline regions and attribution. Verify tile-free arrival alarms.
6. Validate on physical Android and iOS devices with locked screens, poor signal, low power, denied permissions, fast travel and offline journeys lasting 1–12 hours.
7. Review privacy and permissions, configure signing, icons and launch screens, and test release builds.

OS scheduling can delay location updates. Silent mode and notification restrictions can suppress alerts. Never promise tracking after force-stop or power loss. Keep the first release free, local and account-free.
