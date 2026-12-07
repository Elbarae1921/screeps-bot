# Screeps Reference

Verified against: docs.screeps.com/api/, @types/screeps

## Core Constants

```
BODYPART_COST = { move: 50, work: 100, attack: 80, carry: 50, heal: 250, ranged_attack: 150, tough: 10, claim: 600 }
CARRY_CAPACITY = 50 per CARRY part
HARVEST_POWER = 2 energy/tick per WORK
UPGRADE_CONTROLLER_POWER = 1 point/tick per WORK
BUILD_POWER = 5 structure points/tick per WORK
REPAIR_POWER = 100 hits/tick per WORK
ATTACK_POWER = 30 hits/tick
RANGED_ATTACK_POWER = 10 hits/tick
HEAL_POWER = 12 hits/tick (short range), 4 hits/tick (long range)
CREEP_SPAWN_TIME = 3 ticks per body part
CREEP_LIFE_TIME = 1500 ticks
CREEP_CLAIM_LIFE_TIME = 500 ticks
CREEP_CORPSE_RATE = 0.2 (20% of body becomes corpse)
ENERGY_REGEN_TIME = 300 ticks (source regeneration)
ENERGY_DECAY = 1000 (dropped resources: 1 unit decays per 1000 accumulated units per tick)
REPAIR_COST = 0.01 energy per hit repaired
DISMANTLE_POWER = 50 hits/tick per WORK
DISMANTLE_COST = 0.005 energy per hit dismantled
```

## Construction Costs

```
spawn: 15000
extension: 3000
road: 300
constructedWall: 1 per hit
rampart: 1 per hit
container: 5000
link: 5000
storage: 30000
tower: 5000
observer: 8000
powerSpawn: 100000
extractor: 5000
lab: 50000
terminal: 100000
nuker: 100000
```

## Room & Controller

- Room size: 50x50 grid
- Controller levels: 0 (unclaimed) to 8
- Energy sources: 3000 in owned/reserved rooms, 1500 in unreserved rooms, 1000 in Source-Keeper rooms
- Spawn count: 1 (RCL 1-6), 2 (RCL 7), 3 (RCL 8)
- Extension capacity: 50 (RCL 2-6), 100 (RCL 7), 200 (RCL 8)
- Max creep body parts: 50

## Controller Upgrade Costs (total energy to reach that level)

```
Level 1 → 2: 45,000
Level 2 → 3: 135,000
Level 3 → 4: 405,000
Level 4 → 5: 1,215,000
Level 5 → 6: 3,645,000
Level 6 → 7: 10,935,000
Level 7 → 8: 10,935,000
```

## Available Structures by RCL

| RCL | New Structures |
|-----|---------------|
| 1 | 1 Spawn |
| 2 | 5 Extensions (50 cap), Ramparts (300K max hits), Walls |
| 3 | 10 Extensions, Ramparts (1M), Walls, 1 Tower |
| 4 | 20 Extensions, Ramparts (3M), Walls, 1 Tower, Storage |
| 5 | 30 Extensions, Ramparts (10M), Walls, 2 Towers, Storage, 2 Links |
| 6 | 40 Extensions, Ramparts (30M), Walls, 2 Towers, Storage, 3 Links, Extractor, 3 Labs, Terminal |
| 7 | 2 Spawns, 50 Extensions (100 cap), Ramparts (100M), Walls, 3 Towers, Storage, 4 Links, Extractor, 6 Labs, Terminal, Factory |
| 8 | 3 Spawns, 60 Extensions (200 cap), Ramparts (300M), Walls, 6 Towers, Storage, 6 Links, Extractor, 10 Labs, Terminal, Factory, Observer, Power Spawn, Nuker |

## FIND_* Constants

```
FIND_SOURCES, FIND_SOURCES_ACTIVE
FIND_CREEPS, FIND_MY_CREEPS, FIND_HOSTILE_CREEPS, FIND_MY_SPAWNS, FIND_HOSTILE_SPAWNS
FIND_STRUCTURES, FIND_MY_STRUCTURES, FIND_HOSTILE_STRUCTURES
FIND_CONSTRUCTION_SITES, FIND_MY_CONSTRUCTION_SITES, FIND_HOSTILE_CONSTRUCTION_SITES
FIND_FLAGS, FIND_DROPPED_RESOURCES, FIND_MINERALS, FIND_NUKES
FIND_TOMBSTONES, FIND_RUINS, FIND_POWER_CREEPS, FIND_MY_POWER_CREEPS, FIND_HOSTILE_POWER_CREEPS
FIND_DEPOSITS
FIND_EXIT, FIND_EXIT_TOP, FIND_EXIT_RIGHT, FIND_EXIT_BOTTOM, FIND_EXIT_LEFT
```

## ERR_* Constants

```
OK (0), ERR_NOT_OWNER (-1), ERR_NO_PATH (-2), ERR_NAME_EXISTS (-3), ERR_BUSY (-4)
ERR_NOT_FOUND (-5), ERR_NOT_ENOUGH_RESOURCES (-6), ERR_NOT_ENOUGH_ENERGY (-7)
ERR_INVALID_TARGET (-8), ERR_FULL (-9), ERR_NOT_IN_RANGE (-10), ERR_INVALID_ARGS (-11)
ERR_TIRED (-12), ERR_NO_BODYPART (-13), ERR_NOT_ENOUGH_EXTENSIONS (-14)
ERR_RCL_NOT_ENOUGH (-15), ERR_GCL_NOT_ENOUGH (-16)
```

## API Shorthands

- `Memory.rooms[roomName]` is shorthand for `Memory.rooms[room.name]`
- `Room.controller` — the controller structure (undefined if not present)
- `Room.storage` — Storage structure (undefined if not built)
- `Room.terminal` — Terminal structure (undefined if not built)
- `Room.energyAvailable` / `Room.energyCapacityAvailable`
- `Game.spawns` — hash of all spawns in the room
- `Game.creeps[name]` — hash of all creeps
- `Game.powerCreeps[name]` — hash of all power creeps (even unspawned)
- `Game.gpl` — Global Power Level object { level, progress, progressTotal }
- `Game.gcl` — Global Control Level object { level, progress, progressTotal }

## Creep Store Methods

```
store.getCapacity()
store.getFreeCapacity()
store.getUsedCapacity()
store.getFreeCapacity(resourceType)
store.getUsedCapacity(resourceType)
store.get(resourceType)
store.contents // object: { [resourceType]: amount }
```

## Power Creeps

- Available in World (Operator class complete)
- Created with `PowerCreep.create(name, className)`
- Spawned with `PowerCreep.spawn(room, powerSpawn)`
- Powered with `Game.gpl` (Global Power Level from Power Banks or market)
- Require Power Spawn (RCL 8) and power resource to process
- Powers: GENERATE_OPS, OPERATE_SPAWN, OPERATE_TOWER, OPERATE_STORAGE, OPERATE_LAB, OPERATE_EXTENSION, OPERATE_OBSERVER, OPERATE_TERMINAL, OPERATE_CONTROLLER, OPERATE_POWER, FORTIFY, SHIELD, SHIMMER
- Classes: OPERATOR, COMMANDER, EXECUTOR (only OPERATOR fully implemented)

## Ravagers

- Harvest energy from ruins (FIND_RUINS) and tombstones (FIND_TOMBSTONES)
- Ruins have `structure` and `store` properties, decay after some ticks
- Tombstones have `creep` and `store` properties, decay after some ticks
- Can extract RESOURCE_ENERGY from both
