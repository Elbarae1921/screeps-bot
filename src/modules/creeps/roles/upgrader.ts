import { getContainers, getController } from '../../utils/objects';
import { moveToStructure } from '../../utils/path';

// ─── Upgrader Role ────────────────────────────────────────────────

/**
 * Upgrader role: upgrade the room controller using energy from containers.
 * Falls back to harvesting from a source when containers are empty.
 *
 * Work flow:
 *  1. If creep has energy → upgrade controller (if in range)
 *  2. If creep is empty → withdraw from nearest container with energy
 *  3. If no container energy → harvest from nearest active source
 *  4. Repeat each tick
 */
export const upgraderLoop = (creep: Creep) => {
    const room = creep.room;
    if (!room) return;

    const controller = getController(room);
    if (!controller) return;

    // If carrying energy → upgrade the controller
    if (creep.store.getUsedCapacity() > 0) {
        return upgradeController(creep, controller);
    }

    // Empty → try to get energy from containers first
    const result = withdrawFromContainer(creep, room);
    if (result) return;

    // No container energy → harvest from a source
    harvestFromSource(creep, room);
};

// ─── Upgrade Phase ────────────────────────────────────────────────

/**
 * Upgrade the controller if in range, or move toward it.
 */
const upgradeController = (creep: Creep, controller: StructureController) => {
    const range = creep.pos.getRangeTo(controller);

    if (range > 1) {
        moveToStructure(creep, controller);
        return;
    }

    const result = creep.upgradeController(controller);
    if (result === OK) {
        // Check if we still have energy or should go get more
        if (creep.store.getUsedCapacity() <= 0) {
            // Energy exhausted — next tick will trigger withdraw
        }
    } else if (result === ERR_NOT_ENOUGH_ENERGY) {
        // No usable energy in store — next tick will trigger withdraw
    } else if (result === ERR_NOT_IN_RANGE) {
        moveToStructure(creep, controller);
    }
};

// ─── Withdraw Phase ───────────────────────────────────────────────

/**
 * Withdraw energy from the nearest container with energy.
 * Returns true if a withdraw action was attempted (or in range).
 */
const withdrawFromContainer = (creep: Creep, room: Room): boolean => {
    const containers = getContainers(room);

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
        return false; // No energy in containers
    }

    const range = creep.pos.getRangeTo(bestContainer);
    if (range > 1) {
        moveToStructure(creep, bestContainer);
        return true;
    }

    const result = creep.withdraw(bestContainer, RESOURCE_ENERGY);
    if (result === OK || result === ERR_NOT_IN_RANGE) {
        return true;
    }
    // Other errors (full store, etc.) are handled next tick
    return true;
};

// ─── Harvest Phase ────────────────────────────────────────────────

/**
 * Move to and harvest from the nearest active source.
 * This is a fallback when containers have no energy.
 */
const harvestFromSource = (creep: Creep, room: Room) => {
    const activeSources = room.find(FIND_SOURCES_ACTIVE) as Source[];
    if (activeSources.length === 0) return;

    // Use cached source position if available
    const mem = creep.memory as any;
    let source: Source | null = null;

    if (mem.source) {
        const parts = mem.source.split(',').map(Number);
        if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
            const pos = new RoomPosition(parts[0], parts[1], room.name);
            source = activeSources.find((s: Source) => s.pos.isEqualTo(pos)) ?? null;
        }
    }

    if (!source) {
        source = activeSources[0];
        mem.source = source.pos.toString();
    }

    const range = creep.pos.getRangeTo(source);
    if (range > 1) {
        moveToStructure(creep, source);
        return;
    }

    const result = creep.harvest(source);
    if (result === OK) {
        // Check if we should stop harvesting (creep is full)
        const usedCapacity = creep.store.getUsedCapacity();
        const capacity = creep.store.getCapacity(RESOURCE_ENERGY) ?? 0;
        if (usedCapacity >= capacity) {
            delete mem.source; // Reset — go upgrade next tick
        }
    } else if (result === ERR_NOT_IN_RANGE) {
        moveToStructure(creep, source);
    }
};
