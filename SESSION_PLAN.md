# Screeps Bot - Agent Build Plan

## Progress Tracker
- **Current Step**: `14` (done)
- **Last Session**: phase5-expansion (2026-12-07)
- **Notes**: Phase 5 step 13 complete. Zero type errors, zero lint errors. Build verified.

## Session Protocol
Each session should:
1. Read `SESSION_PLAN.md` to see the current step
2. Check `SESSION_LOG.md` for recent context
3. Read `SESSION_CONTEXT.md` for architectural decisions
4. Implement their assigned step(s)
5. Update `SESSION_PLAN.md` with completed steps
6. Write a summary to `SESSION_LOG.md` with what was done and any notes for the next session

---

# Phase 1: Foundation

| # | Step | Status | Notes |
|---|------|--------|-------|
| 1 | Create project structure — folder layout, type declarations, constants | `done` | src/modules/{creeps,rooms,utils,config}, declarations.ts, constants.ts |
| 2 | Implement core helpers — memory management, object resolution, movement helpers, logging | `done` | utils/memory.ts, utils/objects.ts, utils/path.ts, utils/log.ts |
| 3 | Wire up main loop — modular entry points, session ordering | `done` | main.ts: cleanMemory → spawnCreeps → creepWorkers → roomMaintenance → logging |

# Phase 2: Economy (energy management)

| # | Step | Status | Notes |
|---|------|--------|-------|
| 4 | Implement Miner role — harvest sources, deposit energy | `done` | Fixed: `findPath` return type (was `PathStep[]`, now `FindPathResult`), `moveByPath` advances path via `shift()`, `depositEnergy` falls back to extensions and spawns |
| 5 | Implement Harvester role — collect from containers, feed spawns | `done` | withdraw from containers → transfer to spawns/extensions |
| 6 | Implement spawn system — spawn queue, energy allocation, priority | `done` | energy reservation system (500 energy buffer), tick-scoped reset, multi-spawn awareness |

# Phase 3: Creep Lifecycle

| # | Step | Status | Notes |
|---|------|--------|-------|
| 7 | Implement Body Builders — role-specific optimal body parts | `done` | Energy-aware scaling via getBodyParts(): min/max parts per role, greedy scaling by priority, 500-energy buffer |
| 8 | Implement Creep Lifecycle — respawn dead creeps, memory cleanup, role switching | `done` | handleDyingCreeps() (pre-spawn replacements < 100 ticks), cleanupInactiveCreeps(), role mismatch detection, getActiveRoles() |

# Phase 4: Building & Upgrading

| # | Step | Status | Notes |
|---|------|--------|-------|
| 9 | Implement Upgrader role — upgrade controller with energy management | `done` | withdraw from containers → upgrade controller, harvest fallback when empty |
| 10 | Implement Builder role — build & repair structures, priority system | `done` | CS by priority (spawn→extension→container→road→tower), repair damaged structures by damage×priority score, harvest fallback |
| 11 | Implement room maintenance — rebuild destroyed structures from ruins, road maintenance | `done` | scan ruins → recreate CS (tracked in memory to avoid duplicates), road maintenance stub (roads can't be directly repaired in-game), status reporting |

# Phase 5: Expansion & Polish

| # | Step | Status | Notes |
|---|------|--------|-------|
| 12 | Multi-room support — claim new rooms, energy transport between rooms | `done` | Room evaluation (evaluate.ts): economy health scoring, surplus/deficit detection, inter-room connections. Transporter role: collect energy from surplus rooms (terminal → spawn → extension), deliver to needy rooms (terminal → spawn → extension), exit caching for navigation. Claimer role: navigate to target room via exits, call claimController repeatedly, upgrade controller after claiming. Config: ROOM_CONFIGS for per-room overrides. |
| 13 | Config system — externalized priorities, body parts, creep counts | `done` | Unified CONFIG type with all bot settings: role priorities, default creep counts, room configs, energy buffer, death threshold, build/repair priorities, surplus/deficit thresholds, room defaults, memory settings, spawn sign options. Added getRoomCreepCounts() for room-specific overrides. Updated lifecycle.ts: ENERGY_BUFFER, CREEP_DEATH_THRESHOLD, spawn sign config. Updated builder.ts: buildPriority and repairPriority from config. Updated transporter.ts: surplusThreshold, terminalSurplusThreshold from config. Updated evaluate.ts: deficitBalanceThreshold, deficitEnergyThreshold from config. |
| 14 | Visualizations & monitoring — room status overlay, creep stats, debug tools | `done` | Room visualizer (visualizer.ts): minimap overlays using RoomVisual API — economy health with color coding (HEALTHY/MODERATE/STRUGGLING/CRITICAL), controller level, energy bar with fill, creep counts by role. Multi-room summary on primary room minimap showing all managed rooms with health indicators and surplus/deficit lists. Enhanced console logging (log.ts): energy bar with block characters, RCL progress bar, formatted creep roster grouped by role, per-creep detailed stats (lifetime remaining with urgency indicators, energy carry bar, target). Tick counter with session duration tracking, memory usage monitor (bytes and percentage of 2MB limit). Visualization dispatcher with tick-based frequency throttling (configurable overlayFrequency, creepStatsFrequency). |
