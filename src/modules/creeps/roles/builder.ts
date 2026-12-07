import {
    getContainers,
    findConstructionSites,
    isDamaged,
    getDamageRatio
} from '../../utils/objects';
import { moveTo, moveToStructure } from '../../utils/path';

// ─── Builder Role ─────────────────────────────────────────────────

/**
 * Builder role: construct and repair structures in the room.
 *
 * Work flow:
 *  1. If creep has energy and is near a construction site → build
 *  2. If creep has energy but no construction sites → repair damaged structures
 *  3. If creep is empty → withdraw from containers (or harvest as fallback)
 *
 * Construction site priority (highest first):
 *  1. Spawn (enables more creeps)
 *  2. Extension (energy capacity)
 *  3. Container (energy storage)
 *  4. Road (movement efficiency)
 *  5. Tower (defense)
 */
export const builderLoop = (creep: Creep) => {
    const room = creep.room;
    if (!room) return;

    // If carrying energy → build or repair
    if (creep.store.getUsedCapacity() > 0) {
        const sites = findConstructionSites(room);

        // Priority 1: Build nearest construction site
        if (sites.length > 0) {
            const target = findBestConstructionSite(creep, sites);
            if (target) {
                buildConstructionSite(creep, target);
                return;
            }
        }

        // Priority 2: Repair damaged structures (if no construction sites)
        repairDamagedStructures(creep, room);
        return;
    }

    // Empty → withdraw from containers
    withdrawFromContainer(creep, room);
};

// ─── Build Phase ──────────────────────────────────────────────────

/**
 * Find the best construction site to work on, prioritizing by importance
 * and then by proximity to the creep.
 */
const findBestConstructionSite = (
    creep: Creep,
    sites: ConstructionSite[]
): ConstructionSite | null => {
    // Priority values: higher = more important
    const priority: Record<string, number> = {
        [STRUCTURE_SPAWN]: 100,
        [STRUCTURE_EXTENSION]: 90,
        [STRUCTURE_CONTAINER]: 80,
        [STRUCTURE_ROAD]: 70,
        [STRUCTURE_WALL]: 50,
        [STRUCTURE_RAMPART]: 45,
        [STRUCTURE_TOWER]: 40,
        [STRUCTURE_LINK]: 35,
        [STRUCTURE_OBSERVER]: 30,
        [STRUCTURE_STORAGE]: 25,
        [STRUCTURE_EXTRACTOR]: 20,
        [STRUCTURE_LAB]: 15
    };

    let bestSite: ConstructionSite | null = null;
    let bestScore = -Infinity;

    for (const site of sites) {
        const structPriority = priority[site.structureType] ?? 10;
        const distance = creep.pos.getRangeTo(site);

        // Score: high priority + close distance = best
        // Distance weight is inverted so closer = higher score
        const score = structPriority * 10 - distance;
        if (score > bestScore) {
            bestScore = score;
            bestSite = site;
        }
    }

    return bestSite;
};

/**
 * Build the construction site if in range, or move toward it.
 */
const buildConstructionSite = (creep: Creep, site: ConstructionSite) => {
    const range = creep.pos.getRangeTo(site);

    if (range > 1) {
        moveTo(creep, site.pos);
        return;
    }

    const result = creep.build(site);
    if (result === OK) {
        // Check if creep is running out of energy or is full
        const used = creep.store.getUsedCapacity();
        const cap = creep.store.getCapacity(RESOURCE_ENERGY) ?? 0;
        if (used < cap * 0.1) {
            // Almost empty — go get more energy
        }
    } else if (result === ERR_NOT_IN_RANGE) {
        moveTo(creep, site.pos);
    } else if (result === ERR_NOT_ENOUGH_ENERGY) {
        // No usable energy — next tick will trigger withdraw
    }
};

// ─── Repair Phase ─────────────────────────────────────────────────

/**
 * Repair the most damaged structure that is repairable.
 * Priority: structures essential for economy first, then defense.
 */
const repairDamagedStructures = (creep: Creep, room: Room) => {
    const myStructures = room.find(FIND_MY_STRUCTURES, {
        filter: s => isDamaged(s) && s.structureType !== STRUCTURE_RAMPART
    }) as Structure[];

    if (myStructures.length === 0) return;

    // Priority: extensions (energy), spawns, towers, then others
    const priority: Record<string, number> = {
        [STRUCTURE_EXTENSION]: 100,
        [STRUCTURE_SPAWN]: 90,
        [STRUCTURE_TOWER]: 80,
        [STRUCTURE_CONTAINER]: 70,
        [STRUCTURE_LINK]: 60,
        [STRUCTURE_ROAD]: 50,
        [STRUCTURE_OBSERVER]: 40,
        [STRUCTURE_STORAGE]: 35,
        [STRUCTURE_EXTRACTOR]: 30,
        [STRUCTURE_LAB]: 25,
        [STRUCTURE_WALL]: 20
    };

    // Sort by priority (damage ratio * structure priority)
    myStructures.sort((a, b) => {
        const priorityA = priority[a.structureType] ?? 10;
        const priorityB = priority[b.structureType] ?? 10;
        const damageA = getDamageRatio(a);
        const damageB = getDamageRatio(b);
        return damageB * priorityB - damageA * priorityA;
    });

    const target = myStructures[0];
    if (!target) return;

    const range = creep.pos.getRangeTo(target);
    if (range > 1) {
        moveToStructure(creep, target);
        return;
    }

    const result = creep.repair(target);
    if (result === OK) {
        // Check if creep is running low on energy
        const used = creep.store.getUsedCapacity();
        const cap = creep.store.getCapacity(RESOURCE_ENERGY) ?? 0;
        if (used < cap * 0.1) {
            // Almost empty — will go get more next tick
        }
    } else if (result === ERR_NOT_IN_RANGE) {
        moveToStructure(creep, target);
    } else if (result === ERR_NOT_ENOUGH_ENERGY) {
        // No usable energy — next tick will trigger withdraw
    }
};

// ─── Withdraw Phase ───────────────────────────────────────────────

/**
 * Withdraw energy from the nearest container with energy.
 * Falls back to harvesting if no containers have energy.
 */
const withdrawFromContainer = (creep: Creep, room: Room) => {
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
        // No container energy — harvest from a source
        harvestFromSource(creep, room);
        return;
    }

    const range = creep.pos.getRangeTo(bestContainer);
    if (range > 1) {
        moveToStructure(creep, bestContainer);
        return;
    }

    const result = creep.withdraw(bestContainer, RESOURCE_ENERGY);
    if (result === OK || result === ERR_NOT_IN_RANGE) {
        // Action taken
    }
};

// ─── Harvest Fallback ─────────────────────────────────────────────

/**
 * Harvest from the nearest active source when containers are empty.
 */
const harvestFromSource = (creep: Creep, room: Room) => {
    const activeSources = room.find(FIND_SOURCES_ACTIVE) as Source[];
    if (activeSources.length === 0) return;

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
        const used = creep.store.getUsedCapacity();
        const cap = creep.store.getCapacity(RESOURCE_ENERGY) ?? 0;
        if (used >= cap) {
            delete mem.source;
        }
    } else if (result === ERR_NOT_IN_RANGE) {
        moveToStructure(creep, source);
    }
};
