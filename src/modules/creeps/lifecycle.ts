import { CreepRole } from '../creeps/roles';
import { DEFAULT_CREEP_COUNTS, ROLE_PRIORITY, DEFAULT_CONFIG } from '../../config';
import { getCreepsByRole, getSpawns, getRoomEnergy } from '../utils/objects';
import { getBodyParts, calculateBodyCost } from './bodyBuilders';
import { SpawnOptions } from '../../declarations';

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

    // Reserve a safety buffer so spawns always have enough to finish
    const usable = Math.max(0, energyAvailable - reserved - DEFAULT_CONFIG.energyBuffer);

    return usable;
};

/**
 * Spawn a new creep of a given role, if resources allow.
 * Reserves energy upfront, then attempts the spawn.
 * Returns true if a spawn was started.
 */
const trySpawnCreep = (role: CreepRole): boolean => {
    // Calculate energy-aware body based on current room energy
    const roomEnergy = getRoomEnergy();
    const body = getBodyParts(role, roomEnergy, DEFAULT_CONFIG.energyBuffer);
    const energyNeeded = calculateBodyCost(body);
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
            try {
                spawn.spawnCreep([...body], name, {
                    sign: DEFAULT_CONFIG.spawnSign.sign,
                    color: DEFAULT_CONFIG.spawnSign.color
                } as SpawnOptions);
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

// ─── Creep Lifespan Tracking ──────────────────────────────────────

/**
 * Ticks before a creep dies at which we flag it as dying.
 * Spawns will be queued in the next tick to replace it.
 */

/**
 * Track creeps that are near death so replacements can be queued.
 * Returns a list of near-death creep names.
 */
export const getNearDeathCreeps = (): string[] => {
    return Object.values(Game.creeps)
        .filter(c => c.ticksToLive && c.ticksToLive < DEFAULT_CONFIG.creepDeathThreshold)
        .map(c => c.name);
};

/**
 * Check if any creep in the room is near death and queue replacements.
 * Only spawns one replacement per tick to avoid overcommitting.
 */
export const handleDyingCreeps = (): void => {
    const nearDeath = getNearDeathCreeps();
    if (nearDeath.length === 0) return;

    // Spawn replacement for the highest-priority dying creep
    for (const creepName of nearDeath) {
        const creep = Game.creeps[creepName];
        if (!creep) continue;

        const role = (creep.memory as any)?.role as CreepRole | undefined;
        if (!role) continue;

        // Check if this role is still needed
        const neededCount = DEFAULT_CREEP_COUNTS[role] ?? 0;
        const currentCount = getCreepsByRole(role).length;
        if (currentCount >= neededCount) continue; // Role at capacity — try next dying creep

        // Attempt spawn (one per tick)
        if (trySpawnCreep(role)) return; // Success — done this tick
        break; // Failed — no point trying other creeps (likely energy issue)
    }
};

// ─── Role Mismatch Detection ─────────────────────────────────────

/**
 * Active roles are those whose default count is greater than zero.
 */
export const getActiveRoles = (): CreepRole[] => {
    return Object.entries(DEFAULT_CREEP_COUNTS)
        .filter(([, count]) => count > 0)
        .map(([role]) => role as CreepRole);
};

/**
 * Detect creeps whose role is no longer active (count was reduced to 0).
 * These creeps will be left to serve out their remaining life naturally;
 * their memory is cleaned and they are removed from the worker dispatch.
 * Returns the list of creeps with inactive roles.
 */
export const findInactiveRoleCreeps = (): { creep: Creep; role: CreepRole }[] => {
    const activeRoles = getActiveRoles();
    const inactive: { creep: Creep; role: CreepRole }[] = [];

    for (const creep of Object.values(Game.creeps)) {
        const role = (creep.memory as any)?.role as CreepRole | undefined;
        if (role && !activeRoles.includes(role)) {
            inactive.push({ creep, role });
        }
    }

    return inactive;
};

/**
 * Clean memory of inactive-role creeps so they won't be dispatched
 * in future ticks. Also removes their entries from Memory.creeps.
 */
export const cleanupInactiveCreeps = (): void => {
    const inactive = findInactiveRoleCreeps();

    for (const { creep } of inactive) {
        const mem = creep.memory as Record<string, unknown> | undefined;
        if (mem) {
            // Remove role so the dispatcher skips this creep
            mem.role = 'idle';
            // Clean temp keys
            delete mem._temp;
            delete mem._path;
        }
    }
};
