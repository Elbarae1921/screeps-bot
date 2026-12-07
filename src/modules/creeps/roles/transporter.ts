// ─── Transporter Role ──────────────────────────────────────────────
// Moves energy between rooms via terminals, spawns, or extensions.
//
// Work flow:
//  1. If empty → check if current room has surplus energy to collect
//  2. If carrying energy → check if we're in target room and deliver
//  3. If not in target room → navigate through exits

import { moveTo } from '../../utils/path';
import { evaluateAllRooms, findExitToRoom } from '../../rooms/evaluate';
import { DEFAULT_CONFIG } from '../../../config';

interface TransporterMemory {
    role: 'transporter';
    target?: string; // Target room name to deliver energy
    source?: string; // Source room name to collect from (optional)
    cachedExits?: string; // JSON-serialized known exits from current room
    roomVisited?: string; // Room we last arrived in
}

/**
 * Transporter role: move energy between rooms.
 *
 * Behavior depends on what the creep is carrying:
 *  - Empty: collect energy from source room (terminal → spawn → extension)
 *  - Carrying: navigate to target room and deliver energy
 */
export const transporterLoop = (creep: Creep) => {
    const room = creep.room;
    if (!room) return;

    // If carrying energy → try to deliver it
    if (creep.store.getUsedCapacity() > 0) {
        deliverEnergy(creep);
        return;
    }

    // Empty → collect energy from source
    collectEnergy(creep);
};

// ─── Delivery Phase ────────────────────────────────────────────────

/**
 * Deliver energy to the target room.
 * Priority: terminal (if available) → spawn → extension.
 */
const deliverEnergy = (creep: Creep) => {
    const mem = creep.memory as TransporterMemory;
    const targetRoomName = mem.target;
    if (!targetRoomName) return;

    const targetRoom = Game.rooms[targetRoomName];
    if (!targetRoom) {
        // Target room not accessible — try next target
        mem.roomVisited = targetRoomName;
        mem.target = undefined;
        return;
    }

    // Check if we're in the target room
    if (creep.pos.roomName === targetRoomName) {
        const terminal = targetRoom.storage;
        if (terminal) {
            const result = creep.transfer(terminal, RESOURCE_ENERGY);
            if (result === OK) {
                mem.target = undefined;
                mem.source = undefined;
                return;
            }
        }

        // No terminal — deposit to spawn or extension
        deliverToSpawns(creep, targetRoom);
        return;
    }

    // Not in target room — navigate there
    navigateToRoom(creep, targetRoomName);
};

/**
 * Deliver energy to the nearest low-energy spawn or extension.
 */
const deliverToSpawns = (creep: Creep, room: Room) => {
    // Try spawns first (they distribute energy internally)
    const spawns = room.find(FIND_MY_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_SPAWN
    }) as StructureSpawn[];

    let bestTarget: StructureSpawn | StructureExtension | null = null;
    let bestRatio = Infinity;

    for (const spawn of spawns) {
        const energy = spawn.room?.energyAvailable ?? 0;
        const capacity = spawn.room?.energyCapacityAvailable ?? 1;
        const ratio = energy / capacity;
        if (ratio < bestRatio) {
            bestRatio = ratio;
            bestTarget = spawn;
        }
    }

    // Also check extensions
    const extensions = room.find(FIND_MY_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_EXTENSION
    }) as StructureExtension[];

    for (const ext of extensions) {
        const capacity = ext.store.getCapacity(RESOURCE_ENERGY) ?? 1;
        const current = ext.store[RESOURCE_ENERGY] ?? 0;
        const ratio = current / capacity;
        const dist = creep.pos.getRangeTo(ext);

        // Prefer spawns, but accept closer low-energy extensions
        const adjustedRatio = ratio * (dist > 0 ? 1 + dist * 0.1 : 1);
        if (adjustedRatio < bestRatio) {
            bestRatio = adjustedRatio;
            bestTarget = ext;
        }
    }

    if (bestTarget) {
        const range = creep.pos.getRangeTo(bestTarget);
        if (range > 1) {
            moveTo(creep, bestTarget.pos);
            return;
        }
        const result = creep.transfer(bestTarget, RESOURCE_ENERGY);
        if (result === OK) {
            const mem = creep.memory as TransporterMemory;
            mem.target = undefined;
            mem.source = undefined;
        } else if (result === ERR_NOT_IN_RANGE) {
            moveTo(creep, bestTarget.pos);
        }
    } else {
        // No targets — idle
    }
};

// ─── Collection Phase ──────────────────────────────────────────────

/**
 * Collect energy from the source room and navigate to the target.
 */
const collectEnergy = (creep: Creep) => {
    const mem = creep.memory as TransporterMemory;
    const room = creep.room;
    if (!room) return;

    // Check if current room has surplus energy
    const hasSurplus = checkRoomSurplus(room);

    if (hasSurplus) {
        // Collect from terminal first (most efficient)
        const terminal = room.storage;
        if (terminal) {
            const result = creep.withdraw(terminal, RESOURCE_ENERGY);
            if (result === OK) {
                // Set target room if not already set
                if (!mem.target) {
                    const target = findTargetRoom(room.name);
                    if (target) mem.target = target;
                }
                return;
            }
        }

        // Collect from spawn
        const spawns = room.find(FIND_MY_STRUCTURES, {
            filter: s => s.structureType === STRUCTURE_SPAWN
        }) as StructureSpawn[];
        for (const spawn of spawns) {
            if (spawn.spawning) continue;
            const result = creep.withdraw(spawn, RESOURCE_ENERGY);
            if (result === OK) {
                if (!mem.target) {
                    const target = findTargetRoom(room.name);
                    if (target) mem.target = target;
                }
                return;
            }
        }

        // Collect from extension
        const extensions = room.find(FIND_MY_STRUCTURES, {
            filter: s => s.structureType === STRUCTURE_EXTENSION
        }) as StructureExtension[];
        for (const ext of extensions) {
            const result = creep.withdraw(ext, RESOURCE_ENERGY);
            if (result === OK) {
                if (!mem.target) {
                    const target = findTargetRoom(room.name);
                    if (target) mem.target = target;
                }
                return;
            }
        }
    }

    // No surplus — idle
};

/**
 * Check if a room has surplus energy (positive energy balance).
 */
const checkRoomSurplus = (room: Room): boolean => {
    // Quick check: is spawn energy above 80% of capacity?
    const spawns = room.find(FIND_MY_STRUCTURES, {
        filter: s => s.structureType === STRUCTURE_SPAWN
    }) as StructureSpawn[];
    if (spawns.length === 0) return false;

    const totalEnergy = spawns.reduce((sum, s) => sum + (s.room?.energyAvailable ?? 0), 0);
    const totalCapacity = spawns.reduce(
        (sum, s) => sum + (s.room?.energyCapacityAvailable ?? 0),
        0
    );
    const ratio = totalCapacity > 0 ? totalEnergy / totalCapacity : 0;

    // Also factor in terminal energy if available
    const terminal = room.storage;
    if (terminal) {
        const terminalEnergy = terminal.store[RESOURCE_ENERGY] ?? 0;
        if (terminalEnergy > DEFAULT_CONFIG.terminalSurplusThreshold) return true; // Terminal has meaningful surplus
    }

    return ratio > DEFAULT_CONFIG.surplusThreshold;
};

/**
 * Find a suitable target room for energy delivery.
 * Prefers rooms that need energy (low balance).
 */
const findTargetRoom = (sourceRoomName: string): string | null => {
    const allRooms = evaluateAllRooms();
    if (allRooms.length < 2) return null;

    // Sort by energy balance (lowest first — most needy)
    const sorted = [...allRooms].sort((a, b) => a.energyBalance - b.energyBalance);

    // Pick the most needy room that's not the current room
    for (const room of sorted) {
        if (room.name !== sourceRoomName && room.energyBalance < 0) {
            return room.name;
        }
    }

    // Fallback: any room that's not current
    for (const room of sorted) {
        if (room.name !== sourceRoomName) {
            return room.name;
        }
    }

    return null;
};

// ─── Navigation Phase ──────────────────────────────────────────────

/**
 * Navigate from current room to the target room.
 * Uses cached exits when available, otherwise checks all directions.
 */
const navigateToRoom = (creep: Creep, targetRoomName: string) => {
    const mem = creep.memory as TransporterMemory;
    const room = creep.room;
    if (!room) return;

    // Update cached exits if room changed
    if (mem.roomVisited !== room.name) {
        mem.cachedExits = undefined;
        mem.roomVisited = room.name;
    }

    // Find the exit direction to the target room
    const exitDir = mem.cachedExits
        ? getCachedExit(mem, targetRoomName, room)
        : findExitToRoom(room, targetRoomName);

    if (exitDir === null) {
        // No known exit — cache exits and try again next tick
        cacheExits(room);
        return;
    }

    // Move through the exit
    const moveResult = creep.move(exitDir as DirectionConstant);
    if (moveResult === OK) {
        // Successfully moved — verify we're in the target room next tick
    } else if (moveResult === -4) {
        // No path available (ERR_NO_PATH) — try next tick
    } else if (moveResult === -1) {
        // Not enough energy (ERR_NOT_ENOUGH_ENERGY) — try next tick
    } else {
        // Other errors (tired, busy) — try next tick
    }
};

/**
 * Get a cached exit direction for a target room.
 */
const getCachedExit = (
    mem: TransporterMemory,
    targetRoomName: string,
    room: Room
): number | null => {
    const cached = mem.cachedExits ? JSON.parse(mem.cachedExits) : null;
    if (!cached) {
        return findExitToRoom(room, targetRoomName);
    }

    for (const entry of cached) {
        if (entry.room === targetRoomName) {
            return entry.dir as number;
        }
    }
    return null;
};

/**
 * Cache all exit directions from the current room.
 */
const cacheExits = (room: Room) => {
    const mem = Game.creeps[Object.values(Game.creeps)[0]?.name]?.memory as
        | TransporterMemory
        | undefined;
    if (!mem) return;

    const exits: Array<{ room: string; dir: number }> = [];
    const exitDirs = [FIND_EXIT_TOP, FIND_EXIT_RIGHT, FIND_EXIT_BOTTOM, FIND_EXIT_LEFT];

    for (const exitDir of exitDirs) {
        const exitResult = room.find(exitDir as FindConstant);
        if (Array.isArray(exitResult) && exitResult.length > 0) {
            const exitPos = exitResult[0] as RoomPosition;
            exits.push({ room: exitPos.roomName, dir: exitDir });
        }
    }

    mem.cachedExits = JSON.stringify(exits);
};
