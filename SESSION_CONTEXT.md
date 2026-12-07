# Architectural Context

## Screeps Reference
For all game constants, API details, and mechanics, see [`SCEEPS_REFERENCE.md`](./SCEEPS_REFERENCE.md).

## Target
Screeps World, private server. All World features available:
- **Power Creeps**: Available (Operator class, Power Banks, Power Spawns, GPL)
- **Ravagers**: Available (harvest energy from ruins/tombstones)
- **NPC Invaders**: Available (defend rooms)
- **Market**: Available (buy/sell resources)
- **Minerals**: Available (boost creeps in labs)

## Build System
- **Bundler**: Rollup with `rollup-plugin-typescript2`
- **Config**: `rollup.config.js` outputs to `process.env.SCREEPS_SCRIPTS_PATH`
- **Input**: `src/main.ts`
- **Output**: CommonJS format (`require().loop()`)
- **Linting**: ESLint with TypeScript + Prettier
- **Formatting**: Prettier

## Architecture Decisions

### Folder Structure
```
src/
  main.ts              # Entry point, game loop
  declarations.ts      # TypeScript global type extensions
  config.ts            # Configurable constants and defaults
  modules/
    utils/
      memory.ts        # Memory management helpers
      objects.ts       # Object resolution, filtering helpers
      path.ts          # Movement, direction helpers
      log.ts           # Logging and debugging utilities
    creeps/
      roles.ts         # CreepRole enum, body builders, spawn configs
      workers/
        miner.ts       # Miner creep behavior
        harvester.ts   # Harvester creep behavior
        upgrader.ts    # Upgrader creep behavior
        builder.ts     # Builder creep behavior
      lifecycle.ts     # Respawn, cleanup, role management
    rooms/
      build.ts         # Construction & repair logic
      maintenance.ts   # Ruin recovery, road maintenance
      expand.ts        # Multi-room, claiming, transport
```

### Game Loop Order
1. `cleanMemory()` — remove stale creep memory
2. `spawnCreeps()` — evaluate needs, queue spawns
3. `creepWorkers()` — execute behaviors for each role
4. `roomMaintenance()` — rebuild destroyed structures
5. `logRoomStatus()` — output stats to console

### Memory Design
- Creep memory: `{ role: string, target?: string, [key: string]: any }`
- Global memory: `Memory.rooms[roomName]` for room-level state
- No over-engineering — keep memory minimal and serializable

### Code Style
- TypeScript with strict types where practical
- No external dependencies (screeps game API only)
- Pure functions where possible (testable, predictable)
- Avoid global state mutations in helper functions
