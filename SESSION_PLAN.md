# Screeps Bot - Agent Build Plan

## Progress Tracker
- **Current Step**: `1` (in progress)
- **Last Session**: planning (2026-12-07)
- **Notes**: Source is empty stubs. `dist/` is stale — do NOT use as reference. Build system (rollup + ts) in place and working. Target: Screeps World. Both Power Creeps and Ravagers are World features.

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
| 1 | Create project structure — folder layout, type declarations, constants | `in-progress` | src/modules/{creeps,rooms,utils,config}, declarations.ts, constants.ts |
| 2 | Implement core helpers — memory management, object resolution, movement helpers, logging | `pending` | utils/memory.ts, utils/objects.ts, utils/path.ts, utils/log.ts |
| 3 | Wire up main loop — modular entry points, session ordering | `pending` | main.ts: cleanMemory → spawnCreeps → creepWorkers → roomMaintenance → logging |

# Phase 2: Economy (energy management)

| # | Step | Status | Notes |
|---|------|--------|-------|
| 4 | Implement Miner role — harvest sources, deposit energy | `pending` | harvest → moveTo container/spawn, source rotation |
| 5 | Implement Harvester role — collect from containers, feed spawns | `pending` | withdraw from containers → transfer to spawns/extensions |
| 6 | Implement spawn system — spawn queue, energy allocation, priority | `pending` | queue creeps by role priority, manage spawn capacity |

# Phase 3: Creep Lifecycle

| # | Step | Status | Notes |
|---|------|--------|-------|
| 7 | Implement Body Builders — role-specific optimal body parts | `pending` | Miner, Upgrader, Builder configs with energy-aware sizing |
| 8 | Implement Creep Lifecycle — respawn dead creeps, memory cleanup, role switching | `pending` | detect missing roles, spawn replacements, remove stale memory |

# Phase 4: Building & Upgrading

| # | Step | Status | Notes |
|---|------|--------|-------|
| 9 | Implement Upgrader role — upgrade controller with energy management | `pending` | withdraw energy → upgrade controller, mine when empty |
| 10 | Implement Builder role — build & repair structures, priority system | `pending` | build CS by priority, repair damaged structures, withdraw when empty |
| 11 | Implement room maintenance — rebuild destroyed structures from ruins, road maintenance | `pending` | scan ruins → recreate CS, maintain road HP |

# Phase 5: Expansion & Polish

| # | Step | Status | Notes |
|---|------|--------|-------|
| 12 | Multi-room support — claim new rooms, energy transport between rooms | `pending` | room status evaluation, spawn transporter creeps, portal logic |
| 13 | Config system — externalized priorities, body parts, creep counts | `pending` | config.ts with sensible defaults, per-room overrides |
| 14 | Visualizations & monitoring — room status overlay, creep stats, debug tools | `pending` | console logging, visual overlays, status dashboard |
