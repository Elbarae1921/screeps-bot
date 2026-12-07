import { findConstructionSites, getExtensions, isDamaged } from '../utils/objects';
import { createConstructionSite } from './build';

/**
 * All room names the bot is aware of (rooms with spawns or creep targets).
 */
const getBotRooms = (): string[] => {
    const rooms = new Set<string>();
    for (const spawn of Object.values(Game.spawns)) {
        rooms.add(spawn.room.name);
    }
    return Array.from(rooms);
};

// ─── Room Maintenance ─────────────────────────────────────────────

/**
 * Perform comprehensive room maintenance for all bot rooms:
 *  1. Rebuild destroyed structures from ruins
 *  2. Maintain road HP
 *  3. Report room status
 */
export const roomMaintenance = () => {
    const rooms = getBotRooms();
    for (const roomName of rooms) {
        const room = Game.rooms[roomName];
        if (!room) continue;

        recoverFromRuins(room);
        maintainRoads(room);
        reportMaintenanceStatus(room);
    }
};

// ─── Ruin Recovery ────────────────────────────────────────────────

interface RuinWithStructure extends Ruin {
    structureType?: string;
}

/**
 * Scan ruins for destroyed structures and recreate construction sites.
 * Tracks recovered structures in memory to avoid repeated attempts.
 */
const recoverFromRuins = (room: Room) => {
    const roomName = room.name;
    const recovered =
        (Memory.rooms?.[roomName] as RoomMemory & { recoveredStructures?: Record<string, string> })
            ?.recoveredStructures ?? {};

    const ruins = room.find(FIND_RUINS) as RuinWithStructure[];

    for (const ruin of ruins) {
        const structureType = ruin.structureType;
        if (!structureType) continue;

        // Skip if already recovered
        const key = `${ruin.pos.x},${ruin.pos.y}`;
        if (recovered[key]) continue;

        // Recreate the construction site
        const result = createConstructionSite(
            room,
            structureType as BuildableStructureConstant,
            ruin.pos
        );
        if (result === OK) {
            // Mark as recovered so we don't repeatedly try
            Memory.rooms ??= {};
            Memory.rooms[roomName] ??= {};
            const roomMem = Memory.rooms[roomName] as Record<string, unknown> & {
                recoveredStructures: Record<string, string>;
            };
            roomMem.recoveredStructures = {
                ...recovered,
                [key]: structureType
            };
        }
    }
};

// ─── Road Maintenance ─────────────────────────────────────────────

/**
 * Track road maintenance status. Roads decay by ~100 HP per tick when creeps walk on them.
 * This is a placeholder for future road maintenance strategies.
 */
const maintainRoads = (_room: Room) => {
    // Roads decay over time and need to be rebuilt.
    // The builder role handles new road construction via construction sites.
    // Direct road repair is not available in Screeps.
};

// ─── Status Reporting ─────────────────────────────────────────────

/**
 * Output maintenance status to the console for debugging.
 */
const reportMaintenanceStatus = (room: Room) => {
    const sites = findConstructionSites(room);
    const extensions = getExtensions();
    const damagedExtensions = extensions.filter(isDamaged);

    const ruins = room.find(FIND_RUINS) as Ruin[];
    const structuresWithResources = ruins.filter(r => r.store.getUsedCapacity() > 0);

    const stats: string[] = [];
    if (sites.length > 0) stats.push(`${sites.length} CS`);
    if (damagedExtensions.length > 0) stats.push(`${damagedExtensions.length} damaged ext`);
    if (structuresWithResources.length > 0)
        stats.push(`${structuresWithResources.length} ruins with res`);

    if (stats.length > 0) {
        console.log(`[${room.name}] Maintenance: ${stats.join(', ')}`);
    }
};
