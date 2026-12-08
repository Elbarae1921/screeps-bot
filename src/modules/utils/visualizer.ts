// ─── Room Status Visualizer ─────────────────────────────────────
// Draws room status overlays on the minimap using RoomVisual API.
// Provides at-a-glance status without opening the console.

import { evaluateAllRooms, getSurplusRooms, getDeficitRooms, RoomStatus } from '../rooms/evaluate';

// ─── Economy Health Color ────────────────────────────────────────

const HEALTH_COLORS: Record<string, string> = {
    high: '#44ff44',
    medium: '#ffdd44',
    low: '#ff4444',
    critical: '#ff0000',
    unclaimed: '#888888'
};

const HEALTH_LABELS: Record<string, string> = {
    high: 'HEALTHY',
    medium: 'MODERATE',
    low: 'STRUGGLING',
    critical: 'CRITICAL',
    unclaimed: 'UNCLAIMED'
};

/**
 * Get a color string for an economy health score.
 */
const getHealthColor = (health: number, status: string): string => {
    if (status === 'unclaimed') return HEALTH_COLORS.unclaimed;
    if (health >= 70) return HEALTH_COLORS.high;
    if (health >= 40) return HEALTH_COLORS.medium;
    if (health >= 20) return HEALTH_COLORS.low;
    return HEALTH_COLORS.critical;
};

/**
 * Get a display label for an economy health score.
 */
const getHealthLabel = (health: number, status: string): string => {
    if (status === 'unclaimed') return HEALTH_LABELS.unclaimed;
    return HEALTH_LABELS[
        health >= 70 ? 'high' : health >= 40 ? 'medium' : health >= 20 ? 'low' : 'critical'
    ];
};

// ─── Room Overlay Drawing ────────────────────────────────────────

/**
 * Draw a status overlay on a room's minimap.
 * Shows: room name, economy health, controller level, energy status.
 */
export const drawRoomOverlay = (roomName: string, roomStatuses?: RoomStatus[]): void => {
    const room = Game.rooms[roomName];
    if (!room) return;

    const visual = room.visual;

    // Top-left corner position for the overlay
    const ox = 1;
    const oy = 1;
    const style = { fontSize: 8, opacity: 0.9 } as any;
    const styleSmall = { fontSize: 6, opacity: 0.8 } as any;
    const styleTiny = { fontSize: 5, opacity: 0.7 } as any;

    // Room name header
    visual.text(roomName, new RoomPosition(ox, oy, roomName), style);

    // Use cached status if provided, otherwise evaluate
    const roomStatus =
        roomStatuses?.find(s => s.name === roomName) ??
        evaluateAllRooms().find(s => s.name === roomName);

    if (!roomStatus) return;

    const line = oy + 1;
    const healthColor = getHealthColor(roomStatus.economyHealth, roomStatus.status);
    const healthLabel = getHealthLabel(roomStatus.economyHealth, roomStatus.status);
    const styleHealth = { fontSize: 6, color: healthColor, opacity: 0.85 } as any;

    // Economy health
    visual.text(
        `HP:${roomStatus.economyHealth} ${healthLabel}`,
        new RoomPosition(ox, line, roomName),
        styleHealth
    );

    // Controller level
    const controllerLine = line + 1;
    if (roomStatus.controllerLevel !== null) {
        visual.text(
            `RCL${roomStatus.controllerLevel}`,
            new RoomPosition(ox, controllerLine, roomName),
            styleSmall
        );
    }

    // Energy bar (horizontal rectangle at y + 2)
    const energyLine = line + 2;
    const energyPct =
        roomStatus.energyCapacity > 0 ? roomStatus.energyAvailable / roomStatus.energyCapacity : 0;
    const barWidth = 14;
    const barColor = energyPct > 0.7 ? '#44aaff' : energyPct > 0.3 ? '#ffaa44' : '#ff6644';
    const barStyle = { fill: '#333333', opacity: 0.6 } as any;
    const barStyleFilled = { fill: barColor, opacity: 0.8 } as any;

    // Background (empty bar)
    visual.rect(ox + 0.5, energyLine, barWidth, 0.6, barStyle);

    // Foreground (filled portion)
    if (energyPct > 0) {
        visual.rect(ox + 0.5, energyLine, barWidth * energyPct, 0.6, barStyleFilled);
    }

    // Energy text
    visual.text(
        `${roomStatus.energyAvailable}/${roomStatus.energyCapacity}`,
        new RoomPosition(ox + 0.5 + barWidth + 0.5, energyLine - 0.1, roomName),
        styleTiny
    );

    // Creep count by role (y + 3)
    const creepLine = line + 3;
    const roleCounts = getRoomRoleCounts(roomName);
    const creepText = Object.entries(roleCounts)
        .filter(([, count]) => count > 0)
        .map(([role, count]) => `${role[0].toUpperCase()}:${count}`)
        .join(' ');

    if (creepText) {
        visual.text(`Creeps: ${creepText}`, new RoomPosition(ox, creepLine, roomName), styleTiny);
    }
};

// ─── Multi-Room Minimap Summary ──────────────────────────────────

/**
 * Draw a compact summary on the minimap of the primary room
 * showing the status of all other rooms the bot manages.
 */
export const drawMultiRoomSummary = (
    primaryRoomName: string,
    roomStatuses?: RoomStatus[]
): void => {
    const allRooms = roomStatuses ?? evaluateAllRooms();
    if (allRooms.length < 2) return;

    const room = Game.rooms[primaryRoomName];
    if (!room) return;

    const visual = room.visual;
    const surplus = getSurplusRooms(allRooms);
    const deficit = getDeficitRooms(allRooms);

    // Position in the top-right area
    const sx = 20;
    const sy = 1;
    const line = sy;
    const styleHeader = { fontSize: 6, color: '#aaddff', opacity: 0.8 } as any;

    // Header
    visual.text('Rooms:', new RoomPosition(sx, line, primaryRoomName), styleHeader);

    let y = line + 1;
    for (const roomStatus of allRooms) {
        const isPrimary = roomStatus.name === primaryRoomName;
        const statusIcon =
            roomStatus.status === 'unclaimed' ? '!' : roomStatus.status === 'claimed' ? '·' : '●';
        const roomColor = isPrimary
            ? '#ffffff'
            : getHealthColor(roomStatus.economyHealth, roomStatus.status);
        const styleRoomColored = { fontSize: 5, color: roomColor, opacity: 0.75 } as any;

        visual.text(
            `${statusIcon}${roomStatus.name} RCL${roomStatus.controllerLevel ?? '?'} E:${Math.round(
                roomStatus.energyBalance
            )}`,
            new RoomPosition(sx, y, primaryRoomName),
            styleRoomColored
        );
        y++;
    }

    if (surplus.length > 0) {
        const names = surplus.map(r => r.name).join(',');
        visual.text(`Surplus: ${names}`, new RoomPosition(sx, y, primaryRoomName), {
            fontSize: 5,
            color: '#44ff44',
            opacity: 0.7
        } as any);
        y++;
    }

    if (deficit.length > 0) {
        const names = deficit.map(r => r.name).join(',');
        visual.text(`Deficit: ${names}`, new RoomPosition(sx, y, primaryRoomName), {
            fontSize: 5,
            color: '#ff4444',
            opacity: 0.7
        } as any);
    }
};

// ─── Helper Functions ────────────────────────────────────────────

/**
 * Count active creeps by role in a specific room.
 */
const getRoomRoleCounts = (roomName: string): Record<string, number> => {
    const counts: Record<string, number> = {};

    for (const creep of Object.values(Game.creeps)) {
        if (creep.room?.name !== roomName) continue;
        const role = (creep.memory as any)?.role ?? 'unknown';
        counts[role] = (counts[role] ?? 0) + 1;
    }

    return counts;
};
