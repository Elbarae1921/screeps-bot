// ─── Room Evaluation ───────────────────────────────────────────────
// Evaluates room economy health, identifies surplus/deficit rooms,
// and tracks inter-room connections for transporter routing.

import { DEFAULT_CONFIG } from '../../config';

// ─── Room Status ───────────────────────────────────────────────────

export interface RoomStatus {
    name: string;
    controllerLevel: number | null;
    hasTerminal: boolean;
    terminalEnergy: number;
    energyAvailable: number;
    energyCapacity: number;
    energyBalance: number;
    constructionSites: number;
    damagedStructures: number;
    economyHealth: number;
    status: 'unclaimed' | 'claimed' | 'active';
}

/**
 * Evaluate the economy health of a room.
 * Returns a status object with energy balance, controller info,
 * and a health score (0-100).
 */
export const evaluateRoom = (roomName: string): RoomStatus | null => {
    const room = Game.rooms[roomName];
    if (!room) return null;

    const controller = room.controller;
    const hasTerminal = room.storage !== undefined;
    const terminalEnergy =
        hasTerminal && room.storage ? room.storage.store[RESOURCE_ENERGY] ?? 0 : 0;

    const controllerLevel = controller ? controller.level : null;

    const spawns = room.find(FIND_MY_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_SPAWN
    }) as StructureSpawn[];
    const extensions = room.find(FIND_MY_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_EXTENSION
    }) as StructureExtension[];

    const firstSpawn = spawns[0];
    const spawnEnergy = firstSpawn?.room?.energyAvailable ?? 0;
    const extensionEnergy = extensions.reduce(
        (sum, e) => sum + (e.store?.getUsedCapacity() ?? 0),
        0
    );
    const totalEnergy = terminalEnergy + spawnEnergy + extensionEnergy;
    const extensionCapacity = extensions.reduce(
        (sum, e) => sum + (e.store?.getCapacity(RESOURCE_ENERGY) ?? 0),
        0
    );
    const spawnCapacity = firstSpawn?.room?.energyCapacityAvailable ?? 0;
    const totalCapacity = extensionCapacity + spawnCapacity;

    const constructionSites = room.find(FIND_MY_CONSTRUCTION_SITES) as ConstructionSite[];
    const constructionCosts = constructionSites.reduce(
        (sum, cs) => sum + (cs.progressTotal - cs.progress),
        0
    );

    const myStructures = room.find(FIND_MY_STRUCTURES) as Structure[];
    const damagedStructures = myStructures.filter(s => {
        if (s.structureType === STRUCTURE_WALL || s.structureType === STRUCTURE_RAMPART)
            return false;
        const hits = s.hits;
        const hitsMax = s.hitsMax;
        return hits !== undefined && hitsMax !== undefined && hits < hitsMax;
    });
    const repairCosts = damagedStructures.reduce((sum, s) => {
        const damage = s.hitsMax - s.hits;
        return sum + Math.floor(damage * 0.01);
    }, 0);

    const totalNeeds = constructionCosts + repairCosts;
    const energyBalance = totalEnergy - totalNeeds;

    let status: RoomStatus['status'] = 'claimed';
    if (controllerLevel === null) status = 'unclaimed';
    else if (controllerLevel >= 1) status = 'active';

    let economyHealth = Math.round(controllerLevel !== null ? controllerLevel * 10 : 0);
    economyHealth += constructionSites.length > 5 ? 5 : constructionSites.length > 0 ? 2 : 0;
    if (energyBalance > 0) {
        economyHealth += Math.min(Math.floor(energyBalance / 1000), 10);
    } else {
        economyHealth += Math.max(Math.floor(energyBalance / 500), -10);
    }
    economyHealth = Math.max(0, Math.min(100, economyHealth));

    return {
        name: roomName,
        controllerLevel,
        hasTerminal,
        terminalEnergy,
        energyAvailable: totalEnergy,
        energyCapacity: totalCapacity,
        energyBalance,
        constructionSites: constructionSites.length,
        damagedStructures: damagedStructures.length,
        economyHealth,
        status
    };
};

// ─── Room Connections ──────────────────────────────────────────────

/**
 * Get all rooms the bot is aware of (rooms with spawns or creep targets).
 * Used by evaluateAllRooms, cleanRoomMemory, and other room-scoping functions.
 */
export const getBotRooms = (): string[] => {
    const rooms = new Set<string>();

    // All rooms with our spawns
    for (const spawn of Object.values(Game.spawns)) {
        rooms.add(spawn.room.name);
    }

    // Rooms referenced by creep memory (transporter targets, etc.)
    const roomNamePattern = /^W[0-9]+[NSEW][0-9]+$/;
    for (const creep of Object.values(Game.creeps)) {
        const mem = creep.memory as any | undefined;
        const target = mem?.target;
        if (target && typeof target === 'string' && roomNamePattern.test(target)) {
            rooms.add(target);
        }
    }

    return Array.from(rooms);
};

/**
 * Get all rooms that can be entered from the given room.
 * Combines discovered exits with known rooms from memory.
 */
export const getConnectedRooms = (roomName: string): string[] => {
    const room = Game.rooms[roomName];
    if (!room) return [];

    const knownRooms = (Memory.rooms?.[roomName] as RoomMemory)?.knownRooms ?? [];
    const seen = new Set<string>(knownRooms);

    // Check exits in all four directions
    const exitDirs = [FIND_EXIT_TOP, FIND_EXIT_RIGHT, FIND_EXIT_BOTTOM, FIND_EXIT_LEFT];
    for (const exitDir of exitDirs) {
        const exitResult = room.find(exitDir as FindConstant);
        if (Array.isArray(exitResult) && exitResult.length > 0) {
            // Exit found — room is reachable in this direction
            // We store the room name once explored
            const exitPos = exitResult[0] as RoomPosition;
            const targetRoomName = exitPos.roomName;
            if (targetRoomName && !seen.has(targetRoomName)) {
                seen.add(targetRoomName);
            }
        }
    }

    // Save discovered connections to memory for future ticks
    const roomMem = Memory.rooms?.[roomName] as RoomMemory | undefined;
    if (roomMem) {
        roomMem.knownRooms = Array.from(seen);
    }

    return Array.from(seen);
};

/**
 * Update the known rooms list for a room.
 */
export const setKnownRooms = (roomName: string, roomNames: string[]): void => {
    Memory.rooms ??= {};
    if (!Memory.rooms[roomName]) Memory.rooms[roomName] = {};
    const roomMem = Memory.rooms[roomName] as RoomMemory;
    roomMem.knownRooms = roomNames;
};

/**
 * Find the exit direction to a specific neighboring room.
 * Checks exits in all four directions and returns the one leading
 * to the target room, or null if not found.
 */
export const findExitToRoom = (fromRoom: Room, targetRoomName: string): number | null => {
    const exitDirs = [FIND_EXIT_TOP, FIND_EXIT_RIGHT, FIND_EXIT_BOTTOM, FIND_EXIT_LEFT];

    for (const exitDir of exitDirs) {
        const exitResult = fromRoom.find(exitDir as FindConstant);
        if (Array.isArray(exitResult) && exitResult.length > 0) {
            const exitPos = exitResult[0] as RoomPosition;
            if (exitPos.roomName === targetRoomName) {
                return exitDir as number;
            }
        }
    }
    return null;
};

// ─── Room Selection ────────────────────────────────────────────────

/**
 * Evaluate all rooms the bot has access to (rooms with spawns)
 * and return their status objects.
 */
export const evaluateAllRooms = (): RoomStatus[] => {
    const roomNames = getBotRooms();

    const statuses: RoomStatus[] = [];
    for (const roomName of roomNames) {
        const status = evaluateRoom(roomName);
        if (status) statuses.push(status);
    }

    return statuses;
};

/**
 * Find rooms that have excess energy (positive balance).
 */
export const getSurplusRooms = (statuses: RoomStatus[]): RoomStatus[] => {
    return statuses.filter(s => s.energyBalance > 0);
};

/**
 * Find rooms that need energy (negative balance or low energy).
 */
export const getDeficitRooms = (statuses: RoomStatus[]): RoomStatus[] => {
    return statuses.filter(
        s =>
            s.energyBalance < DEFAULT_CONFIG.deficitBalanceThreshold ||
            s.energyAvailable < DEFAULT_CONFIG.deficitEnergyThreshold
    );
};

/**
 * Get the most energy-starved room from the list.
 */
export const getLowestEnergyRoom = (statuses: RoomStatus[]): RoomStatus | null => {
    const deficit = getDeficitRooms(statuses);
    if (deficit.length === 0) return null;
    return deficit.reduce((worst, current) =>
        current.energyBalance < worst.energyBalance ? current : worst
    );
};
