import { CreepRole } from '../creeps/roles';
import { DEFAULT_CREEP_COUNTS, ROLE_PRIORITY, BODY_BUILDERS } from '../../config';
import { getCreepsByRole, getSpawns, getRoomEnergy } from '../utils/objects';

// ─── Energy Reservation ───────────────────────────────────────────
// Reserve a portion of room energy for each pending spawn to prevent
// overcommitting when multiple creeps are queued simultaneously.

interface SpawnReservation {
    role: CreepRole;
    energy: number;
    queuedAt: number;
}

let spawnQueue: SpawnReservation[] = [];
let lastTick = 0;

/**
 * Reset per-tick state. Called once per tick from the main loop.
 */
const resetTickState = () => {
    if (lastTick === Game.tick) return;
    lastTick = Game.tick;
    spawnQueue = [];
};

/**
 * Check how much energy is reserved but not yet allocated.
 */
const getReservedEnergy = (): number => {
    return spawnQueue.reduce((sum, r) => sum + r.energy, 0);
};

/**
 * Queue a creep spawn, reserving its energy cost.
 */
const queueSpawn = (role: CreepRole, energy: number) => {
    spawnQueue.push({ role, energy, queuedAt: Game.tick });
};

// ─── Spawn Management ─────────────────────────────────────────────

/**
 * Calculate how much energy is available for new spawns.
 * Accounts for both current room energy and reserved energy.
 */
const getAvailableEnergyForSpawning = (): number => {
    resetTickState();

    const energyAvailable = getRoomEnergy();
    const reserved = getReservedEnergy();

    // Reserve a 500 energy buffer so spawns always have enough to finish
    const buffer = 500;
    const usable = Math.max(0, energyAvailable - reserved - buffer);

    return usable;
};

/**
 * Spawn a new creep of a given role, if resources allow.
 * Reserves energy upfront, then attempts the spawn.
 * Returns true if a spawn was started.
 */
const trySpawnCreep = (role: CreepRole): boolean => {
    const builder = BODY_BUILDERS[role];
    const energyNeeded = builder.energyCost;
    const available = getAvailableEnergyForSpawning();

    if (available < energyNeeded) {
        return false;
    }

    // Reserve energy for this spawn
    queueSpawn(role, energyNeeded);

    const spawns = getSpawns();
    for (const spawn of spawns) {
        if (!spawn.spawning) {
            const name = getCreepName(role);
            const body = builder.parts;
            try {
                spawn.spawnCreep([...body], name, { color: COLOR_CYAN, sign: true });
                return true;
            } catch {
                // Spawn failed — un-reserve and try next spawn
                spawnQueue = spawnQueue.filter(
                    r => !(r.role === role && r.energy === energyNeeded && r.queuedAt === Game.tick)
                );
                return false;
            }
        }
    }

    // No free spawn — un-reserve
    spawnQueue = spawnQueue.filter(
        r => !(r.role === role && r.energy === energyNeeded && r.queuedAt === Game.tick)
    );
    return false;
};

/**
 * Generate a unique creep name for a given role.
 */
const getCreepName = (role: CreepRole): string => {
    const counter = Memory.creepCounter ?? 0;
    Memory.creepCounter = counter + 1;
    return role + '-' + counter;
};

// ─── Spawn Queue ──────────────────────────────────────────────────

/**
 * Evaluate needs and spawn creeps based on DEFAULT_CREEP_COUNTS.
 * Higher priority roles are spawned first.
 * Energy is reserved to prevent overcommitting.
 */
export const spawnCreeps = () => {
    const roleEntries = Object.entries(DEFAULT_CREEP_COUNTS);

    // Sort by priority (highest first)
    roleEntries.sort(
        (a, b) => (ROLE_PRIORITY[b[0] as CreepRole] ?? 0) - (ROLE_PRIORITY[a[0] as CreepRole] ?? 0)
    );

    for (const [roleStr, count] of roleEntries) {
        const role = roleStr as CreepRole;
        const current = getCreepsByRole(role).length;
        const needed = count - current;

        if (needed <= 0) continue;

        for (let i = 0; i < needed; i++) {
            if (!trySpawnCreep(role)) {
                break; // Out of energy — stop trying
            }
        }
    }
};

// ─── Dead Creep Respawn ──────────────────────────────────────────

/**
 * Respawn creeps that have died or are missing.
 * Checks each role's count against defaults and spawns replacements.
 * Higher priority roles are respawned first.
 */
export const respawnDeadCreeps = (): void => {
    const roleEntries = Object.entries(DEFAULT_CREEP_COUNTS);

    // Sort by priority (highest first)
    roleEntries.sort(
        (a, b) => (ROLE_PRIORITY[b[0] as CreepRole] ?? 0) - (ROLE_PRIORITY[a[0] as CreepRole] ?? 0)
    );

    for (const [roleStr, count] of roleEntries) {
        const role = roleStr as CreepRole;
        const current = getCreepsByRole(role).length;
        const needed = count - current;

        if (needed > 0) {
            for (let i = 0; i < needed; i++) {
                if (!trySpawnCreep(role)) {
                    break;
                }
            }
        }
    }
};
