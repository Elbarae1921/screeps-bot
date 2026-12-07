import { findConstructionSites } from '../utils/objects';
import { moveTo, moveToStructure } from '../utils/path';

// ─── Construction Site Management ─────────────────────────────────

/**
 * Find and build the nearest construction site from the creep's position.
 * Returns true if a build action was taken.
 */
export const buildNearestSite = (creep: Creep, room: Room): boolean => {
    const sites = findConstructionSites(room);
    if (sites.length === 0) return false;

    // Sort by distance
    sites.sort((a, b) => creep.pos.getRangeTo(a) - creep.pos.getRangeTo(b));
    const target = sites[0];

    const range = creep.pos.getRangeTo(target);
    if (range > 1) {
        moveTo(creep, target.pos);
        return true;
    }

    const result = creep.build(target);
    return result === OK;
};

/**
 * Build a specific construction site by position string.
 * Used to resume interrupted construction.
 */
export const buildAtPosition = (creep: Creep, room: Room, pos: RoomPosition): boolean => {
    const sites = findConstructionSites(room);
    const target = sites.find(s => s.pos.x === pos.x && s.pos.y === pos.y);

    if (!target) return false;

    const range = creep.pos.getRangeTo(target);
    if (range > 1) {
        moveTo(creep, target.pos);
        return true;
    }

    const result = creep.build(target);
    return result === OK;
};

// ─── Structure Repair ─────────────────────────────────────────────

/**
 * Repair the most damaged essential structure.
 * Returns true if a repair action was taken.
 */
export const repairMostDamaged = (creep: Creep, room: Room): boolean => {
    const myStructures = room.find(FIND_MY_STRUCTURES, {
        filter: s => {
            if (s.structureType === STRUCTURE_RAMPART) return false;
            const hits = (s as { hits?: number }).hits;
            const hitsMax = (s as { hitsMax?: number }).hitsMax;
            return hits !== undefined && hitsMax !== undefined && hits < hitsMax;
        }
    }) as Structure[];

    if (myStructures.length === 0) return false;

    // Find the most damaged structure
    let target: Structure | null = null;
    let maxDamage = 0;

    for (const s of myStructures) {
        const hits = (s as { hits?: number }).hits ?? 0;
        const hitsMax = (s as { hitsMax?: number }).hitsMax ?? 1;
        const damage = hitsMax - hits;
        if (damage > maxDamage) {
            maxDamage = damage;
            target = s;
        }
    }

    if (!target) return false;

    const range = creep.pos.getRangeTo(target);
    if (range > 1) {
        moveToStructure(creep, target);
        return true;
    }

    const result = creep.repair(target);
    return result === OK;
};

// ─── Construction Site Creation ───────────────────────────────────

/**
 * Place a construction site for a structure at the given position.
 * Used by the maintenance system to rebuild destroyed structures.
 */
export const createConstructionSite = (
    room: Room,
    structureType: BuildableStructureConstant,
    pos: RoomPosition
): ScreepsReturnCode => {
    return room.createConstructionSite(pos, structureType);
};

// ─── Structure Priority List ──────────────────────────────────────

/**
 * Ordered list of structures to build in a room, from highest to lowest priority.
 * This is used by the builder role to determine what to construct next.
 */
export const BUILD_PRIORITY: { type: BuildableStructureConstant; minRCL: number }[] = [
    { type: STRUCTURE_SPAWN, minRCL: 1 },
    { type: STRUCTURE_CONTAINER, minRCL: 1 },
    { type: STRUCTURE_EXTENSION, minRCL: 1 },
    { type: STRUCTURE_ROAD, minRCL: 1 },
    { type: STRUCTURE_TOWER, minRCL: 4 },
    { type: STRUCTURE_LINK, minRCL: 4 },
    { type: STRUCTURE_OBSERVER, minRCL: 4 },
    { type: STRUCTURE_STORAGE, minRCL: 5 },
    { type: STRUCTURE_EXTRACTOR, minRCL: 5 },
    { type: STRUCTURE_LAB, minRCL: 5 },
    { type: STRUCTURE_RAMPART, minRCL: 3 }
];
