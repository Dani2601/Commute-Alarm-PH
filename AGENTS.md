# ParaPo guide for agents and contributors

ParaPo is an offline-first commute alarm for Filipino passengers on Android and iOS. The goal is to alert riders when they enter a chosen radius around their stop. The tagline is “Never miss your stop.”

## Development workflow

### Before making changes

1. Identify the requested outcome. For a review or explanation, answer the question without changing branches. For a change, follow the branch workflow below before editing. Preserve unrelated work, including untracked files.
2. Check [README.md](README.md) for setup and current behavior. Consult [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) for sequencing and [TASKS.md](TASKS.md) for unfinished modules. Verify the current implementation in source.
3. Keep changes focused on the request. The roadmap is context, not an instruction to implement every phase. If a small detail is unspecified, follow the existing pattern and state any consequential assumption. Ask when ambiguity changes the requested outcome or risks data loss.
4. Follow existing patterns in nearby components, tests and configuration. Check callers before changing shared code.

### Branch workflow

- Run `git status --short --branch` and inspect the relevant files before editing code, tests, configuration or documentation.
- Keep `main` as the integration branch. Unless the user explicitly requests otherwise, never edit or commit directly on `main`. Create and switch to a task branch first with `git switch -c feature/<short-description>`. Use `fix/` for bugs or `enhancement/` for refinements.
- Reuse the current branch if it already belongs to the task. If the branch is unrelated or the base is unclear, establish the intended base before switching. Do not discard, stash or mix unrelated work into a new task.
- Verify the active branch with `git branch --show-current` before the first edit. If switching fails, resolve the problem before editing. Bring changes into `main` through a pull request.

### After implementing a change

- Run the relevant automated tests, lint and typecheck using the [verification commands](#verification). Check affected documentation and links.
- Report the exact commands run and their observed results. Include failures, relevant warnings and any retries. Identify checks and platforms skipped or blocked and explain why. Never infer a pass from earlier runs.
- Summarize what changed and how to try any visible behavior.

### When asked for a PR summary

Inspect the actual diff against the intended target branch. Follow [the PR format](docs/reference/merge-request-format.md) and provide a copyable title and complete Markdown description in separate code blocks. Include only verified results. Distinguish local changes from committed changes.

Do not commit, push, open a PR or publish anything unless the user explicitly requests that action. A request for a summary authorizes drafting only.

## Current milestone

**Phase 5 — Online maps and offline alarms.** Follow the [map guide](docs/guides/maps.md). Use MapLibre with OpenFreeMap styles and visible attribution. Keep maps independent of the live monitor and use only validated in-memory fixes. Never bulk download public tiles.

**Background trip alerts.** Follow the [location guide](docs/guides/location.md). Only the live flow may start a watch after consent. Keep readings in memory. Native services own tracking and alerts while backgrounded. Stop updates on pause, exit, arrival or cancellation. Preserve the native trip snapshot until acknowledgement or exit. Keep English and Filipino copy in sync. Store the onboarding language choice via SQLite.

**Local persistence.** Search reads the SQLite catalog. Keep queries in the destination repository, debounce typed input and ignore superseded responses. Resolve recent selections by ID against current catalog rows. Pass the full place including ID and coordinates to Configure. Keep the simulated preview clearly labeled. SQLite stores bookmarks, settings and completed or cancelled trips. Redux mirrors successful writes. Recent searches remain session-only. Preview distance and arrival are simulated. Live trips use system notifications. Map search reads a local place index. Map rendering requires connectivity. Keep custom pins only while referenced by a bookmark or trip record. Alarm sounds use the system default or bundled Chime and Pulse alerts. Startup initializes SQLite with sample destinations and default settings. Restore the three collections through `StorageGate` before mounting navigation. Dispatch writes through `src/store/persistence.ts`. Preserve per-trip settings separately from global defaults. Use `getDatabase()` from `src/database` for access, bind SQL parameters and append versioned migrations. Follow the [database guide](docs/guides/database.md).

- Keep preview actions clearly labeled. Never imply that preview tracks a rider or that a background alarm is armed.
- Use TripMap for the nationwide picker, live trips and previews. Only the rider is simulated in preview. Map browsing loads online tiles and must not automatically request location access. Only an explicit tap on Show my location may request a single foreground fix in the picker. Keep it in memory and separate from the live watch.
- A specific request like “persist saved places with SQLite” expands scope for that feature. Implement and test the requested behavior while keeping unrelated features in preview mode. Update the relevant documentation when the milestone changes.

## Where changes belong

| Area | Files |
| --- | --- |
| Providers and app entry | `App.tsx`, `index.js` |
| Typed navigation | `src/navigation/Root.tsx`, `src/navigation/types.ts` |
| Screens and feature-specific controls | `src/features/` |
| Shared controls and illustration | `src/components/ui.tsx`, `src/components/Jeepney.tsx` |
| NativeWind styling | `tailwind.config.js`, `global.css`, `nativewind-env.d.ts` |
| Theme and fonts | `src/theme/index.ts`, `android/app/src/main/assets/fonts/` (also used by iOS) |
| State, persistence and sample places | `src/store/index.ts`, `src/store/persistence.ts`, `src/commute.ts` |
| SQLite and repositories | `src/database/`, `__tests__/database.test.js` |
| Jest and React Native Testing Library | `__tests__/`, [testing guide](docs/guides/testing.md) |
| Automated PR checks | [GitHub Actions workflow](.github/workflows/checks.yml) |

Use React Native CLI, strict TypeScript, functional components, React Navigation and Redux Toolkit. Keep transient form state local and shared state typed. Keep platform calls and storage out of screen components. Add services and repositories as real integrations are introduced.

Use npm and the existing lockfile. Check compatibility with the versions in `package.json` before adding dependencies. Avoid unrelated upgrades, project reinitialization and edits to generated dependencies.

## Styling with NativeWind

Use NativeWind 4 and Tailwind CSS 3 for new screens, shared components and changes to existing UI. Keep the current React Native CLI setup. The entry point imports `global.css`, Metro uses `withNativeWind`, and Babel loads the `nativewind/babel` preset.

- Use `className` for layout, spacing, colors, typography and press states. Use `contentContainerClassName` for scroll content. Reserve `style` and native props for runtime values, theme variables and APIs that require them, such as React Navigation and Lucide.
- Wrap screens in `Page` from `src/components/ui.tsx`. It provides safe areas, scrolling and NativeWind variables from the Redux light/dark setting. Use semantic utilities such as `bg-canvas`, `bg-surface`, `text-ink`, `text-muted`, `text-accent`, `bg-primary` and `border-divider`. Use `useColors()` for matching native props.
- Define shared palette values in `src/theme/index.ts` and map them in `tailwind.config.js`. Use `font-poppins`, `font-poppins-medium`, `font-poppins-semi` and `font-poppins-bold` for the bundled weights.
- Write complete utility names so Tailwind can detect them. For example, use `selected ? 'bg-primary' : 'bg-tint'`. Avoid constructing partial class names. Keep new UI under the configured content paths.
- After styling changes, check both themes and compare screen spacing with the existing UI. When changing the styling pipeline, verify a native bundle as well as type checks and Jest.

## Interface conventions

- Preserve the Home, Saved Places, Trip History and Settings tabs. Search, Configure, Trip and Arrival use the stack. Update route types alongside navigation changes.
- Use [the Home screenshot](docs/home-ios.png) as a visual reference. Reuse the theme, Poppins, Lucide icons, primary blue `#125DFA` and rounded surfaces. Define reusable colors in the theme.
- Respect safe areas, scaled text, keyboard visibility, accessible labels and touch targets. Check both themes and narrow screens. Include relevant empty, error and permission-denied states.
- Use concise commuter-friendly language and Philippine place names. Keep copy easy to translate between English and Filipino.

## Constraints for future implementation

- Keep core features local, free and usable without internet. Exclude servers, Firebase, accounts, cloud sync, advertising and payments from the initial release.
- Use versioned SQLite migrations and typed repositories. Protect location data and leave detailed GPS logging off by default.
- Use native Kotlin foreground location tracking on Android and Swift Core Location on iOS. Background tracking must work independently of JavaScript timers. Respect permissions, power restrictions, silent mode and Do Not Disturb.
- Use Haversine straight-line distance. Validate GPS accuracy, adapt sampling to speed and distance, prevent duplicate alerts and stop tracking on completion or cancellation. Treat update intervals as targets. Never promise tracking through force-stop or power loss.
- Keep alarms independent of MapLibre tiles. Use licensed map resources with attribution. Keep developer GPS simulation out of production builds.

## Verification

Add or update tests whenever behavior changes. Use Jest for state and logic, and React Native Testing Library for screens. Follow the [testing guide](docs/guides/testing.md). Exercise visible controls with awaited interactions, isolate session state and include a regression test for bug fixes. Run the same checks as CI from the repository root.

```sh
npm run typecheck
npm run lint
npm run test:ci
```

Review coverage for changed behavior in `coverage/index.html`. Never commit generated reports. Distinguish local results from an observed GitHub Actions run. For documentation-only edits, check paths, links and commands against the repository.

For UI changes, inspect the affected screens on an available simulator or emulator. Start Metro with `npm start` and run `npm run ios` or `npm run android` in another terminal. For changes to the commute flow, search for Makati, select Ayala MRT Station, choose a radius, preview the trip, pause and resume, preview arrival, try “Remind Me Closer,” then confirm “I'm Here” and check history.

Build each affected native platform when feasible. Distinguish a successful build from a tested device interaction. Background reliability requires physical-device testing, including locked screens, weak GPS, battery saver, offline travel and long trips.
