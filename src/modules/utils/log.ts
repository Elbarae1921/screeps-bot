import { CreepRole } from '../creeps/roles';
import { getRoomEnergy, getRoomEnergyCapacity } from './objects';
import { evaluateAllRooms, getSurplusRooms, getDeficitRooms, RoomStatus } from '../rooms/evaluate';
import { DEFAULT_CONFIG } from '../../config';
import { drawRoomOverlay, drawMultiRoomSummary } from './visualizer';

// ─── Room Status Logging ─────────────────────────────────────────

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
export const logRoomStatus = (roomStatuses?: RoomStatus[]): void => {
    const spawns = Object.values(Game.spawns);

    if (spawns.length === 0) {
        console.log('No spawns found');
        return;
    }

    for (const spawn of spawns) {
        const room = spawn.room;
        const controller = room.controller;

        // Energy summary with visual bar
        const energy = getRoomEnergy();
        const capacity = getRoomEnergyCapacity();
        const energyPct = capacity > 0 ? Math.round((energy / capacity) * 100) : 0;
        const barWidth = 20;
        const filled = Math.round((energyPct / 100) * barWidth);
        const empty = barWidth - filled;
        const energyBar = '█'.repeat(filled) + '░'.repeat(empty);
        console.log(`[${room.name}] Energy: [${energyBar}] ${energy}/${capacity} (${energyPct}%)`);

        // Controller level
        if (controller) {
            const nextLevelCost =
                controller.level < 8 ? controller.progressTotal - controller.progress : 0;
            const rclStr = `RCL ${controller.level}${'░'.repeat(8 - controller.level)}${'█'.repeat(
                controller.level
            )}`;
            const nextStr = nextLevelCost > 0 ? ` (+'${nextLevelCost} to next)` : ' [MAX]';
            console.log(`   ${rclStr}${nextStr}`);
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
            .map(([role, count]) => `${ROLE_LABELS[role as CreepRole] || '?'}${role}: ${count}`)
            .join(' | ');
        console.log(`   Creeps: ${creepLine}`);
    }

    // Active creep count
    const activeCreeps = Object.values(Game.creeps).filter(c => c.ticksToLive && c.ticksToLive > 0);
    console.log(`   Alive: ${activeCreeps.length}`);

    // Spawn status
    for (const [spawnName, spawnStruct] of Object.entries(Game.spawns)) {
        if (spawnStruct.spawning) {
            const spawnInfo = spawnStruct.spawning;
            const creepName = spawnInfo.name;
            const spawnMem = Memory.creeps[creepName] as any | undefined;
            console.log(
                `   Spawn ${spawnName} -> ${spawnInfo.name} (role: ${spawnMem?.role ?? '?'})`
            );
        }
    }

    // Multi-room summary (use cached data if provided)
    logMultiRoomSummary(roomStatuses);
};

/**
 * Log a summary of all rooms the bot is aware of.
 */
const logMultiRoomSummary = (roomStatuses?: RoomStatus[]): void => {
    const allRooms = roomStatuses ?? evaluateAllRooms();
    if (allRooms.length < 2) return;

    const surplus = getSurplusRooms(allRooms);
    const deficit = getDeficitRooms(allRooms);

    console.log('\n--- Rooms ---');
    for (const room of allRooms) {
        const statusIcon =
            room.status === 'unclaimed' ? '!' : room.status === 'claimed' ? '·' : '●';
        console.log(
            `  ${statusIcon} ${room.name} RCL${room.controllerLevel ?? '?'} | ` +
                `E:${room.energyAvailable} B:${Math.round(room.energyBalance)} | ` +
                `HP:${room.economyHealth} | ` +
                `CS:${room.constructionSites} DMG:${room.damagedStructures}`
        );
    }

    if (surplus.length > 0) {
        console.log(`  Surplus: ${surplus.map(r => r.name).join(', ')}`);
    }
    if (deficit.length > 0) {
        console.log(`  Deficit: ${deficit.map(r => r.name).join(', ')}`);
    }
};

// ─── Per-Creep Detailed Stats ────────────────────────────────────

/**
 * Log detailed statistics for each creep in the game.
 * Shows role, lifetime remaining, energy carried, and target.
 * Controlled by config: creepStatsFrequency.
 */
export const logCreepStats = (): void => {
    const creeps = Object.values(Game.creeps);
    if (creeps.length === 0) {
        console.log('No creeps found');
        return;
    }

    // Group creeps by role
    const byRole: Record<string, typeof creeps> = {};
    for (const creep of creeps) {
        const role = (creep.memory as any)?.role ?? 'unknown';
        if (!byRole[role]) byRole[role] = [];
        byRole[role].push(creep);
    }

    console.log('\n--- Creep Stats ---');

    for (const [role, roleCreeps] of Object.entries(byRole)) {
        console.log(`\n[${role.toUpperCase()}] (${roleCreeps.length})`);

        for (const creep of roleCreeps) {
            const mem = creep.memory as any | undefined;
            const used = creep.store.getUsedCapacity() ?? 0;
            const cap = creep.store.getCapacity() ?? 0;
            const energyPct = cap > 0 ? Math.round((used / cap) * 100) : 0;
            const ticksToLive = creep.ticksToLive ?? '?';

            // Determine urgency color based on ticksToLive
            let statusSymbol = '●';
            if (typeof ticksToLive === 'number') {
                if (ticksToLive < DEFAULT_CONFIG.creepDeathThreshold) {
                    statusSymbol = '!'; // Dying soon
                } else if (ticksToLive < DEFAULT_CONFIG.creepDeathThreshold * 3) {
                    statusSymbol = '~'; // Getting low
                }
            }

            const carryBar =
                used > 0 && cap > 0
                    ? `[${'█'.repeat(Math.round((energyPct / 100) * 10))}${'░'.repeat(
                          10 - Math.round((energyPct / 100) * 10)
                      )}]`
                    : '[  -  ]';

            console.log(
                `  ${statusSymbol} ${creep.name} | ${carryBar} ${used}/${cap} | ` +
                    `TTL:${ticksToLive} | Target:${mem?.target ?? '-'}`
            );
        }
    }
};

// ─── Tick Counter & Performance ──────────────────────────────────

let tickCounter = 0;
let lastTickNumber = 0;
let tickStartTime = 0;

/**
 * Track and log tick performance.
 * Shows total ticks run, average tick time, and memory usage.
 * Controlled by config: logTickCounter and logMemoryStats.
 */
export const logTickPerformance = (): void => {
    const currentTick = Game.tick;

    // Detect first tick or new session
    if (lastTickNumber === 0) {
        tickCounter = 1;
        tickStartTime = Date.now();
        lastTickNumber = currentTick;
        return;
    }

    // Count actual ticks (not skipped ticks)
    const ticksSinceLast = currentTick - lastTickNumber;
    tickCounter += ticksSinceLast;
    lastTickNumber = currentTick;

    // Calculate elapsed time since first tick
    const elapsedMs = Date.now() - tickStartTime;
    const elapsedSec = Math.round(elapsedMs / 1000);
    const elapsedMin = Math.floor(elapsedSec / 60);
    const remainingSec = elapsedSec % 60;

    // Memory usage
    const memoryUsage = getMemoryUsage();
    const memoryPct = getMemoryUsagePercent();

    console.log(
        `Tick #${tickCounter} | ` +
            `Session: ${elapsedMin}m${remainingSec}s | ` +
            `Memory: ${memoryUsage} (${memoryPct}%)`
    );
};

/**
 * Get current memory usage in bytes.
 * Based on JSON serialization size of global memory.
 */
export const getMemoryUsage = (): number => {
    try {
        return JSON.stringify(Memory).length;
    } catch {
        return 0;
    }
};

/**
 * Get memory usage as a percentage of the 2MB limit.
 */
export const getMemoryUsagePercent = (): number => {
    const limit = 2 * 1024 * 1024; // 2MB
    return Math.round((getMemoryUsage() / limit) * 100);
};

// ─── Debug Logging ───────────────────────────────────────────────

/**
 * Log a debug message prefixed with the room name.
 */
export const logDebug = (roomName: string, message: string): void => {
    if (!DEFAULT_CONFIG.logging.verbose) return;
    console.log(`[DEBUG ${roomName}] ${message}`);
};

/**
 * Log an info message prefixed with the room name.
 */
export const logInfo = (roomName: string, message: string): void => {
    console.log(`[INFO ${roomName}] ${message}`);
};

/**
 * Log a warning message prefixed with the room name.
 */
export const logWarn = (roomName: string, message: string): void => {
    console.log(`[WARN ${roomName}] ${message}`);
};

/**
 * Log a creep's current state.
 */
export const logCreepState = (creep: Creep): void => {
    const mem = creep.memory as any | undefined;
    const used = creep.store.getUsedCapacity() ?? 0;
    const cap = creep.store.getCapacity() ?? 0;
    console.log(
        `[${creep.name}] role=${mem?.role ?? '?'} target=${mem?.target ?? '-'} ` +
            `carry=${used}/${cap}`
    );
};

// ─── Visualization Dispatcher ────────────────────────────────────

let lastOverlayTick = 0;
let lastStatsTick = 0;

/**
 * Run visualization and logging updates based on frequency config.
 * Handles overlay drawing and stat logging with tick-based throttling.
 */
export const runVisualizationChecks = (roomStatuses?: RoomStatus[]): void => {
    const currentTick = Game.tick;

    // Room overlays
    if (DEFAULT_CONFIG.visualize.overlay) {
        const shouldOverlay = currentTick % DEFAULT_CONFIG.visualize.overlayFrequency === 0;
        if (shouldOverlay && currentTick !== lastOverlayTick) {
            lastOverlayTick = currentTick;
            runOverlays(roomStatuses);
        }
    }

    // Creep stats
    if (DEFAULT_CONFIG.logging.logCreepStats) {
        const shouldStats = currentTick % DEFAULT_CONFIG.logging.creepStatsFrequency === 0;
        if (shouldStats && currentTick !== lastStatsTick) {
            lastStatsTick = currentTick;
            logCreepStats();
        }
    }

    // Tick counter / memory
    if (DEFAULT_CONFIG.logging.logTickCounter || DEFAULT_CONFIG.logging.logMemoryStats) {
        logTickPerformance();
    }
};

/**
 * Draw room overlays for all active rooms.
 */
const runOverlays = (roomStatuses?: RoomStatus[]): void => {
    const primaryRoom = Object.keys(Game.spawns)[0];

    if (DEFAULT_CONFIG.visualize.overlayPrimaryRoomOnly && primaryRoom) {
        drawRoomOverlay(primaryRoom, roomStatuses);
    } else {
        const allRooms = roomStatuses ?? evaluateAllRooms();
        for (const roomStatus of allRooms) {
            drawRoomOverlay(roomStatus.name, roomStatuses);
        }
    }

    // Multi-room summary on primary room minimap
    if (primaryRoom) {
        drawMultiRoomSummary(primaryRoom, roomStatuses);
    }
};
