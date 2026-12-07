import { BodyPart } from '../../config';
import { BODYPART_COST, MAX_BODY_PARTS } from '../../constants';
import { CreepRole } from './roles';

/**
 * Configuration for a role's body parts with min/max bounds.
 * The min is always included; parts are added in scalePriority order
 * up to the max, constrained by available energy.
 */
export interface ScalableBodyConfig {
    minParts: readonly BodyPart[];
    maxParts: readonly BodyPart[];
    scalePriority: BodyPart[];
}

/**
 * All scalable body configs for each role.
 * Designed so that adding parts improves the role's core function
 * (more work → faster harvest/build/upgrade, more carry → more cargo).
 */
export const SCALABLE_BODIES: Record<CreepRole, ScalableBodyConfig> = {
    miner: {
        minParts: ['work', 'work', 'carry', 'move'],
        maxParts: ['work', 'work', 'work', 'carry', 'move'],
        scalePriority: ['work', 'carry', 'move']
    },
    harvester: {
        minParts: ['work', 'carry', 'carry', 'move'],
        maxParts: ['work', 'carry', 'carry', 'carry', 'move'],
        scalePriority: ['carry', 'move', 'work']
    },
    upgrader: {
        minParts: ['work', 'work', 'carry', 'move'],
        maxParts: ['work', 'work', 'work', 'carry', 'move'],
        scalePriority: ['work', 'carry', 'move']
    },
    builder: {
        minParts: ['work', 'work', 'carry', 'carry', 'move'],
        maxParts: ['work', 'work', 'work', 'carry', 'carry', 'move'],
        scalePriority: ['work', 'carry', 'move']
    },
    transporter: {
        minParts: ['carry', 'carry', 'carry', 'move', 'move'],
        maxParts: ['carry', 'carry', 'carry', 'carry', 'move', 'move', 'move'],
        scalePriority: ['carry', 'move']
    },
    attacker: {
        minParts: ['attack', 'attack', 'tough', 'move'],
        maxParts: ['attack', 'attack', 'attack', 'tough', 'move'],
        scalePriority: ['attack', 'tough', 'move']
    },
    healer: {
        minParts: ['heal', 'heal', 'move'],
        maxParts: ['heal', 'heal', 'move', 'move'],
        scalePriority: ['move', 'heal']
    },
    claimer: {
        minParts: ['claim', 'move', 'move', 'move'],
        maxParts: ['claim', 'move', 'move', 'move', 'move', 'move'],
        scalePriority: ['move']
    }
};

/**
 * Calculate the energy cost of a set of body parts.
 */
export const calculateBodyCost = (parts: readonly BodyPart[]): number => {
    return parts.reduce((sum, part) => sum + BODYPART_COST[part], 0);
};

/**
 * Calculate optimal body parts for a role based on available energy.
 * Starts with minimum parts and greedily adds parts in priority order
 * until the energy budget is exhausted or maxParts is reached.
 *
 * @param role - The creep role to build
 * @param availableEnergy - Total energy available in the room
 * @param buffer - Energy to reserve as safety buffer (default 500)
 * @returns Array of body part type strings
 */
export const getBodyParts = (
    role: CreepRole,
    availableEnergy: number,
    buffer = 500
): BodyPart[] => {
    const config = SCALABLE_BODIES[role];
    if (!config) return [];

    const energyBudget = Math.max(0, availableEnergy - buffer);
    const parts = [...config.minParts];
    let cost = calculateBodyCost(parts);

    for (const part of config.scalePriority) {
        if (parts.length >= MAX_BODY_PARTS) break;

        const currentCount = parts.filter(p => p === part).length;
        const maxCount = config.maxParts.filter(p => p === part).length;

        while (currentCount < maxCount && cost + BODYPART_COST[part] <= energyBudget) {
            parts.push(part);
            cost += BODYPART_COST[part];
        }
    }

    return parts;
};

/**
 * Get the energy cost of the optimal body for a role at the given
 * room energy level (with the same buffer logic as getBodyParts).
 */
export const getBodyCost = (role: CreepRole, availableEnergy: number, buffer = 500): number => {
    return calculateBodyCost(getBodyParts(role, availableEnergy, buffer));
};
