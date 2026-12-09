# Joshua Tree RV Homestead — Developer & Reskin Index

A modular Mojave Solarpunk survival simulation built with React, TypeScript, Vite, and Tailwind CSS v4. All simulation logic lives in zero-DOM TypeScript under `src/sim/` so the core rules and save snapshots port cleanly to Godot 4.x.

---

## 1. Module Map

### Simulation Engine (`src/sim/` — Zero DOM)
- `src/sim/SimCore.ts` — Public engine facade (`tick`, `subscribe`, `serialize`, `deserialize`, `startNewRun`, action dispatchers, QA mutators).
- `src/sim/types.ts` — Canonical state tree (`SimState`), domain events, quest records, and action contracts.
- `src/sim/data.ts` — Tunable balance constants (`BALANCE`), seasons, plot tiers, desert crops, catalog items, and neighbor profiles.
- `src/sim/stateFactory.ts` — Default `SimState` factory and backwards-compatible save migration (`normalizeImportedState`).
- `src/sim/utils.ts` — Deterministic math helpers (`clamp`, `deterministicHash`, `formatClock`, season/heat helpers).
- `src/sim/environmentSim.ts` — Hourly insolation curve, thermal derating, wind gusts, 3-day forecasts, and weather transitions.
- `src/sim/powerSim.ts` — PV/wind generation, 12V DC / 120V AC load balancing, 2,000W inverter breaker trips, and LiFePO4 BMS protection.
- `src/sim/waterGardenSim.ts` — Fresh/grey/black water tanks, greywater bio-filter auto-irrigation, rain catchment, and wicking beds.
- `src/sim/playerSim.ts` — Hydration, calories, hygiene, rest, morale, cabin fever, resilient traits, cooking, and leisure actions.
- `src/sim/economySim.ts` — Rotating neighbor Co-Op gigs, homestead catalog upgrades, and RV cab town runs.
- `src/sim/tutorialQuests.ts` — 8-step playable QA tutorial quest loop wired to `src/i18n`.
- `src/sim/worldGeometry.ts` — World bounds, ladder zones, and station interactable hitboxes.
- `src/sim/qaRunner.ts` — `validateSimInvariants`, `QaLoopRecorder` (live playtest tracker + JSON export), and `runScriptedQaScenario` (3 automated headless verification loops).

### Writer Copy & Translation Catalog (`src/i18n/` — Zero DOM)
- `src/i18n/en.ts` — Single source of truth (`EN_COPY`) for visible UI strings, terminology, quests, neighbor dialogue, and sim messages.
- `src/i18n/index.ts` — Locale registry (`LOCALES`), `setLocale()`, `getCopy()`, and `{token}` interpolation helper `t()`.

### Art Reskin & Theme Tokens (`src/assets/` + `src/index.css`)
- `src/assets/assetManifest.ts` — Optional paid art image paths (`ASSET_MANIFEST`) for neighbor portraits, avatar sprite, structures, and sky overlay. Unset or failing slots automatically fall back to built-in vector/canvas renderers.
- `src/index.css` — Centralized Tailwind v4 `@theme` tokens and semantic `--jt-*` CSS variables.

### UI & Canvas View Layer (`src/components/`, `src/audio/`)
- `src/App.tsx` — Root shell wiring `SimCore`, dual tablets, `QaLoopRecorder`, `localStorage`, and modals.
- `src/components/SetupScreen.tsx` — Zero-scroll desktop setup (Avatar Customizer on left; Parcel, Season, and Launch bar on right).
- `src/components/TelemetryBar.tsx` — Top HUD bar (time, cash, battery, water, morale, speed controls, tablet toggles).
- `src/components/FieldTablet.tsx` — Left monitor tablet (`Live` gauges/alerts + `Log` 3-day forecast & event log).
- `src/components/ActionTablet.tsx` — Right action tablet switching between `Quests & Dialogue` and proximity-synced `Station Panel`.
- `src/components/stations/*` — Modular station views (`QuestsAndGigsPanel`, `PowerAndWaterStations`, `TownAndCoopStations`, `RvLivingStations`).
- `src/components/HomesteadCanvas.tsx` — Side-scrolling 2D viewport loop, single-shot `Space`/`E`/`F` input latch, camera tracking, and walk-away auto-close proximity tracker.
- `src/components/canvas/*` — Pure painter functions (`drawSkyAndMountains`, `drawExteriorScene`, `drawInteriorScene`, `drawAvatar`).
- `src/components/NeighborPortrait.tsx` — Portrait widget using `ASSET_MANIFEST.portraits` with automatic SVG fallback.
- `src/components/QaDebugDrawer.tsx` — Developer mutators, Live Loop Recorder controls, Scripted Auto-Runner, and JSON inspector.
- `src/components/DaySummaryModal.tsx`, `src/components/OutcomeModal.tsx` — Dawn ledger & Day 14/Game Over dialogs.
- `src/audio/soundEngine.ts` — Web Audio synthesizer for UI clicks, desert wind ambience, alerts, and station feedback.

---

## 2. Common Workflows

### For Writers & Translators
1. Open `src/i18n/en.ts` and edit any visible string, quest instruction, neighbor quote, or UI label while keeping `{token}` placeholders intact.
2. To add a language (e.g. Spanish), copy `src/i18n/en.ts` to `src/i18n/es.ts`, translate values, register it in `LOCALES` inside `src/i18n/index.ts`, and call `setLocale('es')`.

### For Artists (Paid Art Reskinning)
1. Drop exported images (`.png`, `.webp`, or `.svg`) into `public/assets/...`.
2. Set the corresponding path in `ASSET_MANIFEST` inside `src/assets/assetManifest.ts` (hitboxes in `src/sim/worldGeometry.ts` stay untouched).
3. Update palette or font tokens in `src/index.css` to reskin cards, borders, and accent buttons globally.

### Preserved Structural Feature Hooks
- `homestead.interiorDecor` (`SimState`) + dashed anchor frames in `drawInteriorScene.ts` — ready for future interior RV decor placement.
- `avatar.activity` (`IDLE | WALK | GUITAR | READ | SLEEP`) — ready for animated seated/playing poses.
- `simCore.registerQuestListener()` & `simCore.skipTutorial()` — ready for custom narrative quest packs or skip-tutorial flow.
- `window.DEV_HOOKS` — browser console access for external automated QA harnesses.

### For QA Testers
- Open the **QA** drawer (or press `` ` ``) during gameplay.
- Click **Record Loop** while playtesting to track action counts, quest completions, and live invariant checks (`NaN`, bounds, scene sync), then click **Export Loop JSON** for bug reports.
- Click any **Auto-Run Scenario** (`8-Step Quest Loop`, `3-Day Survival`, `Heat & Breaker Stress`) to verify core simulation invariants headlessly in milliseconds without altering your live run.
