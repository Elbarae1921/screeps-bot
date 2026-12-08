import { CreepRole } from '../creeps/roles';

// ─── Structure Resolution ─────────────────────────────────────────

/**
 * Find all structures of a specific type in a room.
 */
export const findStructuresByType = (room: Room, structureType: string): Structure[] => {
    return room.find(FIND_MY_STRUCTURES, {
        filter: s => s.structureType === structureType
    }) as Structure[];
};

/**
 * Get all containers in a room.
 */
export const getContainers = (room: Room): StructureContainer[] => {
    return room.find(FIND_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_CONTAINER
    }) as StructureContainer[];
};

/**
 * Get all spawns in the current room.
 */
export const getSpawns = (): StructureSpawn[] => {
    return Object.values(Game.spawns);
};

/**
 * Get all extensions in the current room.
 */
export const getExtensions = (roomName?: string): StructureExtension[] => {
    const targetRoom = roomName ?? Object.values(Game.spawns)[0]?.room.name;
    if (!targetRoom) return [];
    const room = Game.rooms[targetRoom];
    if (!room) return [];
    return room.find(FIND_MY_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_EXTENSION
    }) as StructureExtension[];
};

/**
 * Get room energy capacity (sum of all extensions + spawn energy).
 */
export const getRoomEnergyCapacity = (): number => {
    const spawns = Object.values(Game.spawns);
    const extensions = getExtensions();
    const extensionCapacity = extensions.reduce(
        (sum, ext) => sum + (ext.store.getCapacity(RESOURCE_ENERGY) ?? 0),
        0
    );
    const firstSpawn = spawns[0];
    const spawnEnergy = firstSpawn?.room?.energyCapacityAvailable ?? 0;
    return extensionCapacity + spawnEnergy;
};

/**
 * Get room available energy.
 * Includes spawn energy, terminal energy, and extension energy for consistency
 * with evaluateRoom() energy calculations.
 */
export const getRoomEnergy = (): number => {
    const spawns = Object.values(Game.spawns);
    const extensions = getExtensions();

    const spawnEnergy = spawns.reduce((sum, spawn) => sum + (spawn.room.energyAvailable ?? 0), 0);

    const extensionEnergy = extensions.reduce(
        (sum, ext) => sum + (ext.store?.getUsedCapacity() ?? 0),
        0
    );

    // Include terminal energy if available
    const terminal = spawns[0]?.room?.storage;
    const terminalEnergy = terminal?.store?.getUsedCapacity() ?? 0;

    return spawnEnergy + extensionEnergy + terminalEnergy;
};

// ─── Controller Resolution ────────────────────────────────────────

/**
 * Get the controller for a room.
 */
export const getController = (room: Room): StructureController | null => {
    return room.controller ?? null;
};

// ─── Source Resolution ────────────────────────────────────────────

/**
 * Find all sources in a room.
 */
export const getSources = (room: Room): Source[] => {
    return room.find(FIND_SOURCES) as Source[];
};

/**
 * Find active sources (not being drained by keepers).
 */
export const getActiveSources = (room: Room): Source[] => {
    return room.find(FIND_SOURCES_ACTIVE) as Source[];
};

// ─── Creep Filtering ──────────────────────────────────────────────

/**
 * Get all creeps of a given role.
 */
export const getCreepsByRole = (role: CreepRole): Creep[] => {
    return Object.values(Game.creeps).filter(creep => (creep.memory as any)?.role === role);
};

/**
 * Count creeps by role.
 */
export const countCreepsByRole = (role: CreepRole): number => {
    return getCreepsByRole(role).length;
};

// ─── Target Resolution ────────────────────────────────────────────

/**
 * Find the nearest container to a position.
 */
export const findNearestContainer = (from: RoomPosition, room: Room): StructureContainer | null => {
    const containers = getContainers(room);
    if (containers.length === 0) return null;

    let nearest: StructureContainer | null = null;
    let nearestRange = Infinity;

    for (const container of containers) {
        const range = from.getRangeTo(container);
        if (range < nearestRange) {
            nearestRange = range;
            nearest = container;
        }
    }

    return nearest;
};

/**
 * Find the nearest spawn to a position.
 */
export const findNearestSpawn = (from: RoomPosition): StructureSpawn | null => {
    const spawns = getSpawns();
    if (spawns.length === 0) return null;

    let nearest: StructureSpawn | null = null;
    let nearestRange = Infinity;

    for (const spawn of spawns) {
        const range = from.getRangeTo(spawn);
        if (range < nearestRange) {
            nearestRange = range;
            nearest = spawn;
        }
    }

    return nearest;
};

/**
 * Find the nearest extension with lowest energy ratio (for energy transfer).
 */
export const findNearestLowestExtension = (
    from: RoomPosition,
    room: Room
): StructureExtension | null => {
    const extensions = room.find(FIND_MY_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_EXTENSION
    }) as StructureExtension[];

    if (extensions.length === 0) return null;

    let nearest: StructureExtension | null = null;
    let nearestRatio = Infinity;

    for (const ext of extensions) {
        const capacity = ext.store.getCapacity(RESOURCE_ENERGY);
        const current = ext.store[RESOURCE_ENERGY] || 0;
        const ratio = capacity && capacity > 0 ? current / capacity : 0;
        const range = from.getRangeTo(ext);

        // Prefer closer extensions with lower energy ratio
        if (range <= 3 && ratio < nearestRatio) {
            nearestRatio = ratio;
            nearest = ext;
        }
    }

    return nearest;
};

/**
 * Find tombstones with energy (for ravagers).
 */
export const findTombstonesWithEnergy = (room: Room): Tombstone[] => {
    return room.find(FIND_TOMBSTONES, {
        filter: t => {
            const energy = t.store[RESOURCE_ENERGY];
            return energy !== undefined && energy > 0;
        }
    }) as Tombstone[];
};

/**
 * Find ruins with resources (for ravagers).
 */
export const findRuinsWithResources = (room: Room): Ruin[] => {
    return room.find(FIND_RUINS, {
        filter: r => {
            const energy = r.store[RESOURCE_ENERGY];
            return energy !== undefined && energy > 0;
        }
    }) as Ruin[];
};

/**
 * Find construction sites in a room.
 */
export const findConstructionSites = (room: Room): ConstructionSite[] => {
    return room.find(FIND_MY_CONSTRUCTION_SITES) as ConstructionSite[];
};

/**
 * Check if a structure is damaged.
 */
export const isDamaged = (structure: Structure): boolean => {
    const s = structure as { hits?: number; hitsMax?: number };
    return s.hits !== undefined && s.hitsMax !== undefined && s.hits < s.hitsMax;
};

/**
 * Get the damage ratio of a structure (0 = full HP, 1 = destroyed).
 */
export const getDamageRatio = (structure: Structure): number => {
    const s = structure as { hits?: number; hitsMax?: number };
    if (!s.hits || !s.hitsMax) return 0;
    return 1 - s.hits / s.hitsMax;
};
