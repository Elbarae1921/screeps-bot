// ─── Memory management helpers: get/set creep memory, clean stale memory

// ─── Room Memory Helper ───────────────────────────────────────────

/** Get room memory, creating it if needed. Uses the built-in Memory.rooms. */
export const getRoomMemory = (roomName: string): RoomMemory => {
    if (!Memory.rooms) {
        Memory.rooms = {};
    }
    if (!Memory.rooms[roomName]) {
        Memory.rooms[roomName] = {};
    }
    return Memory.rooms[roomName];
};

/** Set a value on room memory. */
export const setRoomMemory = (roomName: string, key: string, value: unknown): void => {
    const roomMem = getRoomMemory(roomName);
    (roomMem as Record<string, unknown>)[key] = value;
};

/** Delete room memory entirely. */
export const deleteRoomMemory = (roomName: string): void => {
    if (Memory.rooms) {
        delete Memory.rooms[roomName];
    }
};

// ─── Creep Memory Helpers ─────────────────────────────────────────

/**
 * Read a creep's memory into a typed CreepMemory object.
 * Screeps only allows serializable data in creep.memory.
 */
export const getCreepMemory = (creepName: string): CreepMemory => {
    const creep = Game.creeps[creepName];
    if (!creep) return { role: 'idle' };
    return creep.memory as CreepMemory;
};

/** Set a creep's memory (must be serializable). */
export const setCreepMemory = (creepName: string, memory: CreepMemory): void => {
    const creep = Game.creeps[creepName];
    if (creep) {
        creep.memory = memory;
    }
};

// ─── Clean Stale Memory ───────────────────────────────────────────

/**
 * Remove temp flags from creep memory.
 * Called at the start of every tick.
 */
export const cleanCreepMemory = (): void => {
    for (const name of Object.keys(Game.creeps)) {
        const mem = Game.creeps[name].memory as Record<string, unknown> | undefined;
        if (mem) {
            delete mem._temp;
            delete mem._path;
        }
    }
};

/**
 * Remove stale entries from Memory.rooms for rooms that the bot
 * no longer has a spawn in. Prevents memory bloat over time.
 */
export const cleanRoomMemory = (): void => {
    if (!Memory.rooms) return;

    const activeRooms = new Set<string>();

    // Mark rooms that still have our spawns
    for (const spawn of Object.values(Game.spawns)) {
        activeRooms.add(spawn.room.name);
    }

    // Also mark rooms referenced by creep memory (transporters, etc.)
    for (const creep of Object.values(Game.creeps)) {
        const mem = creep.memory as any | undefined;
        if (mem?.target) {
            activeRooms.add(mem.target);
        }
    }

    // Delete stale room entries
    for (const roomName of Object.keys(Memory.rooms)) {
        if (!activeRooms.has(roomName)) {
            delete Memory.rooms[roomName];
        }
    }
};

/**
 * Remove stale memory entries from Memory.creeps for creeps that no longer exist.
 * Called at the start of every tick to prevent memory bloat.
 */
export const cleanStaleCreepMemory = (): void => {
    if (!Memory.creeps) return;
    const existingNames = new Set(Object.keys(Game.creeps));
    const staleCreeps = Object.keys(Memory.creeps).filter(name => !existingNames.has(name));
    for (const name of staleCreeps) {
        delete Memory.creeps[name];
    }
};

// ─── Main cleanMemory entry point (called from main.ts) ───────────

export const cleanMemory = (): void => {
    cleanCreepMemory();
    cleanStaleCreepMemory();
    cleanRoomMemory();
};
