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
