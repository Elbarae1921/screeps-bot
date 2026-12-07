import { CreepRole } from '../creeps/roles';
import { getRoomEnergy, getRoomEnergyCapacity } from './objects';

// ─── Room Status Logging ──────────────────────────────────────────

const ROLE_LABELS: Record<CreepRole, string> = {
    miner: 'M',
    harvester: 'H',
    upgrader: 'U',
    builder: 'B',
    transporter: 'T',
    attacker: 'A',
    healer: 'L',
    claimer: 'C'
};

/**
 * Log a summary of room status to the console.
 * Includes energy levels, creep counts, and controller level.
 */
export const logRoomStatus = (): void => {
    const spawns = Object.values(Game.spawns);

    if (spawns.length === 0) {
        console.log('No spawns found');
        return;
    }

    for (const spawn of spawns) {
        const room = spawn.room;
        const controller = room.controller;

        // Energy summary
        const energyPct =
            getRoomEnergyCapacity() > 0
                ? Math.round((getRoomEnergy() / getRoomEnergyCapacity()) * 100)
                : 0;
        console.log(
            '[' +
                room.name +
                '] Energy: ' +
                getRoomEnergy() +
                '/' +
                getRoomEnergyCapacity() +
                ' (' +
                energyPct +
                '%)'
        );

        // Controller level
        if (controller) {
            const nextLevelCost =
                controller.level < 8 ? controller.progressTotal - controller.progress : 0;
            const rclStr = 'RCL ' + controller.level;
            const nextStr = nextLevelCost > 0 ? ' (+' + nextLevelCost + ' to next)' : ' [MAX]';
            console.log('   ' + rclStr + nextStr);
        }
    }

    // Creep counts by role
    const roleCounts: Record<string, number> = {};
    for (const creep of Object.values(Game.creeps)) {
        const role = (creep.memory as any)?.role ?? 'unknown';
        roleCounts[role] = (roleCounts[role] ?? 0) + 1;
    }

    if (Object.keys(roleCounts).length > 0) {
        const creepLine = Object.entries(roleCounts)
            .map(([role, count]) => (ROLE_LABELS[role as CreepRole] || '?') + role + ':' + count)
            .join(' ');
        console.log('   Creeps: ' + creepLine);
    }

    // Active creep count
    const activeCreeps = Object.values(Game.creeps).filter(c => c.ticksToLive && c.ticksToLive > 0);
    console.log('   Alive: ' + activeCreeps.length);

    // Spawn status
    for (const [spawnName, spawnStruct] of Object.entries(Game.spawns)) {
        if (spawnStruct.spawning) {
            const spawnInfo = spawnStruct.spawning;
            const creepName = spawnInfo.name;
            const spawnMem = Memory.creeps[creepName] as any | undefined;
            console.log(
                '   Spawn ' +
                    spawnName +
                    ' -> ' +
                    spawnInfo.name +
                    ' (role: ' +
                    (spawnMem?.role ?? '?') +
                    ')'
            );
        }
    }
};

/**
 * Log a debug message prefixed with the room name.
 */
export const logDebug = (roomName: string, message: string): void => {
    console.log('[DEBUG ' + roomName + '] ' + message);
};

/**
 * Log an info message prefixed with the room name.
 */
export const logInfo = (roomName: string, message: string): void => {
    console.log('[INFO ' + roomName + '] ' + message);
};

/**
 * Log a warning message prefixed with the room name.
 */
export const logWarn = (roomName: string, message: string): void => {
    console.log('[WARN ' + roomName + '] ' + message);
};

/**
 * Log a creep's current state.
 */
export const logCreepState = (creep: Creep): void => {
    const mem = creep.memory as any | undefined;
    const used = creep.store.getUsedCapacity() ?? 0;
    const cap = creep.store.getCapacity() ?? 0;
    console.log(
        '[' +
            creep.name +
            '] role=' +
            (mem?.role ?? '?') +
            ' target=' +
            (mem?.target ?? '-') +
            ' carry=' +
            used +
            '/' +
            cap
    );
};
