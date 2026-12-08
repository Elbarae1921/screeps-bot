import {
    getSources,
    getActiveSources,
    findNearestLowestExtension,
    findNearestSpawn
} from '../../utils/objects';
import { moveToStructure } from '../../utils/path';

/**
 * Miner role: harvest energy sources and deposit into containers or spawns.
 * This is a basic implementation — full version in Step 4.
 */
export const minerLoop = (creep: Creep) => {
    const mem = creep.memory as any;
    const sourceName = mem.source as string | undefined;
    const room = creep.room;
    if (!room) return;

    // Find a source to work on if none assigned
    let source: Source | null = null;
    if (sourceName) {
        const parts = sourceName.split(',').map(Number);
        if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
            const pos = new RoomPosition(parts[0], parts[1], room.name);
            const sources = getSources(room);
            source = sources.find((s: Source) => s.pos.isEqualTo(pos)) ?? null;
        }
    }

    if (!source) {
        const activeSources = getActiveSources(room);
        if (activeSources.length > 0) {
            source = activeSources[0];
            mem.source = source.pos.toString();
        } else {
            // No active sources — idle until next tick
            return;
        }
    }

    const range = creep.pos.getRangeTo(source);

    if (range > 1) {
        moveToStructure(creep, source);
        return;
    }

    // Harvest energy
    const result = creep.harvest(source);
    if (result === OK) {
        // Check if we should deposit
        const carry = creep.store.getUsedCapacity();
        if (carry && carry > 0) {
            depositEnergy(creep);
        }
        return;
    }

    // Harvest failed — check if source is blocked
    if (result === ERR_NOT_IN_RANGE) {
        moveToStructure(creep, source);
    }
};

/**
 * Transfer energy from the creep to a nearby container or spawn.
 */
const depositEnergy = (creep: Creep) => {
    const mem = creep.memory as any;
    const room = creep.room;
    if (!room) return;

    // 1. Try containers first (existing behavior)
    const containers = room.find(FIND_STRUCTURES, {
        filter: (s: Structure) => s.structureType === STRUCTURE_CONTAINER
    }) as StructureContainer[];

    for (const container of containers) {
        if (creep.pos.getRangeTo(container) <= 1) {
            const result = creep.transfer(container, RESOURCE_ENERGY);
            if (result === OK) {
                // Only clear source if it's no longer active
                const activeSources = room.find(FIND_SOURCES_ACTIVE) as Source[];
                if (mem.source && !activeSources.some(s => s.pos.toString() === mem.source)) {
                    delete mem.source;
                }
                return;
            }
        }
    }

    // 2. Fallback: nearest extension with lowest energy ratio
    const nearestExt = findNearestLowestExtension(creep.pos, creep.room);
    if (nearestExt) {
        const range = creep.pos.getRangeTo(nearestExt);
        if (range > 1) {
            moveToStructure(creep, nearestExt);
        } else {
            const result = creep.transfer(nearestExt, RESOURCE_ENERGY);
            if (result === OK) {
                const activeSources = room.find(FIND_SOURCES_ACTIVE) as Source[];
                if (mem.source && !activeSources.some(s => s.pos.toString() === mem.source)) {
                    delete mem.source;
                }
                return;
            }
        }
    }

    // 3. Fallback: nearest spawn
    const nearestSpawn = findNearestSpawn(creep.pos);
    if (nearestSpawn) {
        const range = creep.pos.getRangeTo(nearestSpawn);
        if (range > 1) {
            moveToStructure(creep, nearestSpawn);
        } else {
            const result = creep.transfer(nearestSpawn, RESOURCE_ENERGY);
            if (result === OK) {
                const activeSources = room.find(FIND_SOURCES_ACTIVE) as Source[];
                if (mem.source && !activeSources.some(s => s.pos.toString() === mem.source)) {
                    delete mem.source;
                }
                return;
            }
        }
    }
};
