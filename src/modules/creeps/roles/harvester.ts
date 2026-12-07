import { getContainers, findNearestLowestExtension, findNearestSpawn } from '../../utils/objects';
import { moveToStructure } from '../../utils/path';

/**
 * Harvester role: collect energy from containers and deliver to spawns/extensions.
 *
 * Work flow:
 *  1. If creep has energy → deposit to nearest low-energy extension or spawn
 *  2. If creep is empty → withdraw from nearest container with energy
 *  3. Repeat each tick
 */
export const harvesterLoop = (creep: Creep) => {
    const room = creep.room;
    if (!room) return;

    // If carrying energy → deliver to a spawn or extension
    if (creep.store.getUsedCapacity() > 0) {
        return depositEnergy(creep);
    }

    // Empty → go withdraw from a container
    withdrawFromContainer(creep, room);
};

// ─── Deposit Phase ────────────────────────────────────────────────

/**
 * Transfer energy to the nearest extension with low energy,
 * or to a spawn if it's not busy.
 */
const depositEnergy = (creep: Creep) => {
    const room = creep.room;
    if (!room) return;

    // 1. Try nearest extension with lowest energy ratio
    const nearestExt = findNearestLowestExtension(creep.pos, room);
    if (nearestExt) {
        const range = creep.pos.getRangeTo(nearestExt);
        if (range > 1) {
            moveToStructure(creep, nearestExt);
            return;
        }
        const result = creep.transfer(nearestExt, RESOURCE_ENERGY);
        if (result === OK) return; // Deposit succeeded
        // Transfer failed (extension full) → try spawn
    }

    // 2. Fallback: nearest spawn that's not spawning
    const nearestSpawn = findNearestSpawn(creep.pos);
    if (nearestSpawn) {
        const range = creep.pos.getRangeTo(nearestSpawn);
        if (range > 1) {
            moveToStructure(creep, nearestSpawn);
            return;
        }
        if (!nearestSpawn.spawning) {
            const result = creep.transfer(nearestSpawn, RESOURCE_ENERGY);
            if (result === OK) return; // Deposit succeeded
        }
    }

    // 3. No suitable deposit target — re-evaluate next tick
};

// ─── Withdraw Phase ───────────────────────────────────────────────

/**
 * Move to the nearest container that has energy and withdraw.
 */
const withdrawFromContainer = (creep: Creep, room: Room) => {
    const containers = getContainers(room);

    // Find the container closest to the creep that has energy
    let bestContainer: StructureContainer | null = null;
    let bestDistance = Infinity;

    for (const container of containers) {
        const energy = container.store.getUsedCapacity() ?? 0;
        if (energy <= 0) continue;

        const dist = creep.pos.getRangeTo(container);
        if (dist < bestDistance) {
            bestDistance = dist;
            bestContainer = container;
        }
    }

    if (!bestContainer) {
        // No energy in any container — idle until next tick
        return;
    }

    const range = creep.pos.getRangeTo(bestContainer);
    if (range > 1) {
        moveToStructure(creep, bestContainer);
        return;
    }

    // Withdraw energy from container
    const result = creep.withdraw(bestContainer, RESOURCE_ENERGY);
    if (result === OK) {
        // Withdraw succeeded — check if creep is full or nearly full
        // and could return now. Otherwise stay at container for next tick.
    } else if (result === ERR_NOT_IN_RANGE) {
        moveToStructure(creep, bestContainer);
    }
    // Other errors (full, etc.) are handled naturally on next tick
};
