import { findConstructionSites, getExtensions } from '../utils/objects';

// ─── Room Maintenance ─────────────────────────────────────────────

/**
 * Perform basic room maintenance:
 * - Rebuild construction sites for destroyed structures (ruins)
 * - Maintain road HP where possible
 */
export const roomMaintenance = () => {
    // Stub: Step 11 will implement full room maintenance
    // - Scan ruins → recreate construction sites
    // - Repair damaged roads using available energy/creeps
    // - Manage rampart HP

    const spawn = Game.spawns['Spawn1'];
    if (!spawn) return;

    const room = spawn.room;

    // Count construction sites for diagnostics
    const sites = findConstructionSites(room);
    const extensions = getExtensions();
    const damagedExtensions = extensions.filter(ext => {
        const s = ext as { hits?: number; hitsMax?: number };
        return s.hits !== undefined && s.hitsMax !== undefined && s.hits < s.hitsMax;
    });

    if (sites.length > 0) {
        console.log(
            '[' +
                room.name +
                '] Maintenance: ' +
                sites.length +
                ' construction sites, ' +
                damagedExtensions.length +
                ' damaged extensions'
        );
    }
};
