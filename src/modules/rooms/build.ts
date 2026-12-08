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
