// ─── Direction Helpers ────────────────────────────────────────────

// Map direction constants to delta
const DELTA_MAP: Record<string, { x: number; y: number }> = {
    '1,0': { x: 1, y: -1 }, // TOP
    '1,1': { x: 1, y: 0 }, // TOP_RIGHT
    '0,1': { x: 1, y: 1 }, // RIGHT
    '-1,1': { x: 0, y: 1 }, // BOTTOM_RIGHT
    '-1,0': { x: -1, y: 1 }, // BOTTOM
    '-1,-1': { x: -1, y: 0 }, // BOTTOM_LEFT
    '0,-1': { x: -1, y: -1 }, // LEFT
    '1,-1': { x: 0, y: -1 } // TOP_LEFT
};

const DELTA_TO_DIR: Record<string, DirectionConstant> = {};
for (const [key, delta] of Object.entries(DELTA_MAP)) {
    DELTA_TO_DIR[delta.x + ',' + delta.y] = key as unknown as DirectionConstant;
}

/**
 * Get the direction from one position to another (single step).
 * Returns 0 if positions are the same.
 */
export const findDirectionTo = (from: RoomPosition, to: RoomPosition): DirectionConstant | 0 => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;

    const clampedDx = Math.sign(dx);
    const clampedDy = Math.sign(dy);

    if (clampedDx === 0 && clampedDy === 0) return 0;

    return DELTA_TO_DIR[clampedDx + ',' + clampedDy] ?? 0;
};

// ─── Move Helpers ─────────────────────────────────────────────────

/**
 * Move a creep toward a target position with proper pathfinding.
 * Uses the built-in moveByPath which handles obstacles correctly.
 * Returns the result of the move action.
 */
export const moveTo = (creep: Creep, target: RoomPosition, opts?: { range?: number }): number => {
    const range = opts?.range ?? 1;
    const distance = creep.pos.getRangeTo(target);

    if (distance <= range) {
        return OK;
    }

    // Use the room's pathfinder for obstacle avoidance
    const path = creep.room?.findPath(creep.pos, target, {
        ignoreCreeps: false,
        ignoreDestructibleStructures: true,
        maxOps: 2000
    });

    if (!path || path.length === 0) {
        // No path found — try moving directly (may fail if blocked)
        const direction = findDirectionTo(creep.pos, target);
        if (direction === 0) return OK;
        return creep.move(direction);
    }

    return moveByPath(creep, path);
};

/**
 * Move a creep toward a structure target.
 */
export const moveToStructure = (
    creep: Creep,
    target: Structure | Creep | Source,
    opts?: { range?: number }
): number => {
    return moveTo(creep, target.pos, opts);
};

/**
 * Move a creep toward another creep.
 */
export const moveToCreep = (creep: Creep, target: Creep, opts?: { range?: number }): number => {
    return moveTo(creep, target.pos, opts);
};

// ─── Path Finding ─────────────────────────────────────────────────

/**
 * Find a path from one position to another using Room.findPath.
 * Returns an array of PathStep objects.
 */
export const findPath = (
    roomName: string,
    from: RoomPosition,
    to: RoomPosition,
    opts?: {
        ignoreCreeps?: boolean;
        ignoreDestructibleStructures?: boolean;
    }
): PathStep[] => {
    const room = Game.rooms[roomName];
    if (!room) return [];

    return room.findPath(from, to, {
        ignoreCreeps: opts?.ignoreCreeps ?? false,
        ignoreDestructibleStructures: opts?.ignoreDestructibleStructures
    });
};

/**
 * Check if a path exists from one position to another.
 * Returns the path cost, or undefined if no path exists.
 */
export const findPathCost = (
    roomName: string,
    from: RoomPosition,
    to: RoomPosition,
    opts?: {
        ignoreCreeps?: boolean;
        ignoreDestructibleStructures?: boolean;
    }
): number | undefined => {
    const room = Game.rooms[roomName];
    if (!room) return undefined;

    const result = room.findPath(from, to, {
        ignoreCreeps: opts?.ignoreCreeps ?? false,
        ignoreDestructibleStructures: opts?.ignoreDestructibleStructures
    });

    return result.length > 0 ? result.length : undefined;
};

/**
 * Move a creep using a pre-computed path (array of PathStep).
 *
 * The path array is mutated in-place: when the creep reaches a step
 * (range <= 1), that step is popped and the creep continues toward
 * the next step on the following tick. The caller passes their path
 * array directly and calls this function each tick until the array
 * is empty and the function returns `OK`.
 *
 * Returns the result of the move, or `OK` when adjacent to the
 * current step or the path is exhausted.
 */
export const moveByPath = (creep: Creep, path: PathStep[]): number => {
    if (path.length === 0) {
        return OK;
    }

    const step = path[0];
    const target = new RoomPosition(step.x, step.y, creep.pos.roomName);
    const range = creep.pos.getRangeTo(target);

    if (range <= 1) {
        // Reached this step — consume it and recurse toward the next
        path.shift();
        return moveByPath(creep, path);
    }

    const direction = findDirectionTo(creep.pos, target);
    if (direction === 0) {
        return OK;
    }

    return creep.move(direction);
};

// ─── Exit Helpers ─────────────────────────────────────────────────

/**
 * Find the exit direction from one room to another.
 * Returns ERR_NO_PATH (-2) if no exit exists.
 */
export const findExitTo = (fromRoom: Room, toRoom: Room): number => {
    return Game.map.findExit(fromRoom.name, toRoom.name);
};

/**
 * Get all exit directions from a room.
 */
export const findAllExits = (room: Room): number[] => {
    const exits: number[] = [];
    for (const exitDir of [FIND_EXIT_TOP, FIND_EXIT_RIGHT, FIND_EXIT_BOTTOM, FIND_EXIT_LEFT]) {
        const exit = room.find(exitDir as FindConstant);
        if (exit.length > 0) {
            exits.push(exitDir);
        }
    }
    return exits;
};
