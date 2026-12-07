import { CreepRole } from '../creeps/roles';
import { DEFAULT_CREEP_COUNTS, ROLE_PRIORITY, BODY_BUILDERS } from '../../config';
import { getCreepsByRole, getSpawns, getRoomEnergy } from '../utils/objects';

// ─── Spawn Management ─────────────────────────────────────────────

/**
 * Spawn a new creep of a given role, if resources allow.
 * Returns true if a spawn was started.
 */
const trySpawnCreep = (role: CreepRole): boolean => {
    const builder = BODY_BUILDERS[role];
    const availableEnergy = getRoomEnergy();

    if (availableEnergy < builder.energyCost) {
        return false;
    }

    const spawns = getSpawns();
    for (const spawn of spawns) {
        if (!spawn.spawning) {
            const name = getCreepName(role);
            const body = builder.parts;
            try {
                spawn.spawnCreep([...body], name, { color: COLOR_CYAN, sign: true });
                return true;
            } catch {
                // Spawn failed (not enough energy, etc.)
                return false;
            }
        }
    }

    return false;
};

/**
 * Generate a unique creep name for a given role.
 */
const getCreepName = (role: CreepRole): string => {
    // Increment the global counter from memory
    const counter = Memory.creepCounter ?? 0;
    Memory.creepCounter = counter + 1;
    return role + '-' + counter;
};

// ─── Spawn Queue ──────────────────────────────────────────────────

/**
 * Evaluate needs and spawn creeps based on DEFAULT_CREEP_COUNTS.
 * Higher priority roles are spawned first.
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

        if (needed <= 0) {
            continue;
        }

        for (let i = 0; i < needed; i++) {
            if (!trySpawnCreep(role)) {
                // Out of energy — stop trying
                break;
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
