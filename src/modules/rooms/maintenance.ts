import { getBotRooms } from '../rooms/evaluate';
import { findConstructionSites, getExtensions, isDamaged } from '../utils/objects';
import { createConstructionSite } from './build';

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
        if (Game.tick % 100 === 0) {
            reportMaintenanceStatus(room);
        }
    }
};

// ─── Ruin Recovery ────────────────────────────────────────────────

interface RuinWithStructure extends Ruin {
    structureType?: string;
}

/**
 * Scan ruins for destroyed structures and recreate construction sites.
 * Tracks recovered structures in memory to avoid repeated attempts.
 * Stale entries are cleaned up when the ruin at that position no longer exists.
 */
const recoverFromRuins = (room: Room) => {
    const roomName = room.name;
    const roomMem = Memory.rooms?.[roomName] as
        | (RoomMemory & { recoveredStructures?: Record<string, string> })
        | undefined;
    const recovered = roomMem?.recoveredStructures ?? {};

    const ruins = room.find(FIND_RUINS) as RuinWithStructure[];

    // Build a set of current ruin positions
    const currentRuinPositions = new Set(ruins.map(r => `${r.pos.x},${r.pos.y}`));

    // Clean up stale entries — ruins that no longer exist were rebuilt or scavenged
    const staleKeys = Object.keys(recovered).filter(key => !currentRuinPositions.has(key));
    if (staleKeys.length > 0) {
        for (const key of staleKeys) {
            delete recovered[key];
        }
        Memory.rooms ??= {};
        Memory.rooms[roomName] ??= {};
        (
            Memory.rooms[roomName] as Record<string, unknown> & {
                recoveredStructures: Record<string, string>;
            }
        ).recoveredStructures = { ...recovered };
    }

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
            const roomMemTyped = Memory.rooms[roomName] as Record<string, unknown> & {
                recoveredStructures: Record<string, string>;
            };
            roomMemTyped.recoveredStructures = {
                ...recovered,
                [key]: structureType
            };
        }
    }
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
