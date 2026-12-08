// ─── Creep Roles ──────────────────────────────────────────────────

export const CreepRole = {
    miner: 'miner',
    harvester: 'harvester',
    upgrader: 'upgrader',
    builder: 'builder',
    transporter: 'transporter',
    attacker: 'attacker',
    healer: 'healer',
    claimer: 'claimer'
} as const;

export type CreepRole = (typeof CreepRole)[keyof typeof CreepRole];

/**
 * Check if a string is a valid CreepRole.
 * Prevents silent failures from corrupted creep memory.
 */
export const isValidRole = (role: unknown): role is CreepRole => {
    return typeof role === 'string' && role in CreepRole;
};
