// ─── Claimer Role ──────────────────────────────────────────────────
// Claims new rooms by moving to an adjacent room and claiming the controller.
//
// Work flow:
//  1. If not in target room → navigate to it via exits
//  2. If in target room → claim controller (repeatedly until successful)
//  3. If claimed → upgrade controller

import { moveTo } from '../../utils/path';
import { findExitToRoom } from '../../rooms/evaluate';

interface ClaimerMemory {
    role: 'claimer';
    target: string; // Room name to claim
    claimed: boolean; // Whether controller was claimed
}

/**
 * Claimer role: claim unclaimed rooms and upgrade the controller.
 *
 * This is a specialized creep that:
 *  1. Moves to the target room through adjacent exits
 *  2. Calls claimController repeatedly until the room is claimed
 *  3. Begins upgrading the controller
 */
export const claimerLoop = (creep: Creep) => {
    const mem = creep.memory as ClaimerMemory;
    const room = creep.room;
    if (!room) return;

    // If already claimed and upgrading → upgrade the controller
    if (mem.claimed) {
        upgradeController(creep);
        return;
    }

    // If in target room → claim the controller
    if (creep.pos.roomName === mem.target) {
        claimInRoom(creep, mem);
        return;
    }

    // Not in target room → navigate there
    navigateToTarget(creep, mem.target);
};

// ─── Claim Phase ───────────────────────────────────────────────────

/**
 * Claim the controller when in the target room.
 * claimController must be called repeatedly (usually 50+ ticks)
 * until the room is claimed.
 */
const claimInRoom = (creep: Creep, mem: ClaimerMemory) => {
    const room = Game.rooms[mem.target];
    if (!room) return;

    const controller = room.controller;
    if (!controller) return;

    const range = creep.pos.getRangeTo(controller);
    if (range > 1) {
        moveTo(creep, controller.pos);
        return;
    }

    const result = creep.claimController(controller);
    if (result === OK) {
        // Check if the room was actually claimed (owner field populated)
        if (controller.owner) {
            // Room claimed — transition to upgrade phase
            mem.claimed = true;
        }
        // If not yet claimed, need more ticks
    } else if ((result as number) === -1) {
        // Not enough energy to continue claiming — will be handled naturally
    } else if ((result as number) === -6) {
        // Room already claimed by another player — give up
        mem.role = 'claimer' as any;
        mem.claimed = true; // Mark as "done" so we stop trying
    } else if ((result as number) === -7) {
        // Not in range
        moveTo(creep, controller.pos);
    }
};

/**
 * Upgrade the controller after claiming.
 * The claimer needs WORK parts to upgrade. If it doesn't have them,
 * it will need to wait for a separate upgrader creep.
 */
const upgradeController = (creep: Creep) => {
    const room = Game.rooms[creep.pos.roomName];
    if (!room) return;

    const controller = room.controller;
    if (!controller) return;

    // Check if this creep has WORK parts for upgrading
    const workParts = creep.body.filter(p => p.type === 'work');
    if (workParts.length === 0) {
        // No work parts — can't upgrade. Mark as idle.
        // A separate upgrader should handle controller upgrades.
        return;
    }

    const range = creep.pos.getRangeTo(controller);
    if (range > 1) {
        moveTo(creep, controller.pos);
        return;
    }

    const result = creep.upgradeController(controller);
    if (result === OK || result === ERR_NOT_ENOUGH_ENERGY) {
        // Upgrading or need more energy — continue next tick
    } else if (result === ERR_NOT_IN_RANGE) {
        moveTo(creep, controller.pos);
    }
};

// ─── Navigation Phase ──────────────────────────────────────────────

/**
 * Navigate to the target room through exits.
 */
const navigateToTarget = (creep: Creep, targetRoomName: string) => {
    const room = creep.room;
    if (!room) return;

    const exitDir = findExitToRoom(room, targetRoomName);
    if (exitDir === null) {
        // No known exit to target room
        console.log(`[${room.name}] No exit to ${targetRoomName}`);
        return;
    }

    const moveResult = creep.move(exitDir as DirectionConstant);
    if (moveResult === OK) {
        // Moving to target room
    } else if (moveResult === -4) {
        // No path available — wait for next tick
    } else if (moveResult === -1) {
        // Not enough energy — wait for next tick
    }
};
