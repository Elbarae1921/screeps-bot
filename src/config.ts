import * as constants from './constants';

export type BodyPart =
    | 'work'
    | 'move'
    | 'attack'
    | 'carry'
    | 'heal'
    | 'ranged_attack'
    | 'tough'
    | 'claim';

// ─── Role Priority ────────────────────────────────────────────────
// Higher number = higher priority when allocating spawns
export const ROLE_PRIORITY = {
    miner: 100,
    harvester: 90,
    upgrader: 80,
    builder: 70,
    transporter: 60,
    attacker: 50,
    healer: 40,
    claimer: 30
} as const;

// ─── Default Creep Counts (per room) ──────────────────────────────
export const DEFAULT_CREEP_COUNTS = {
    miner: 1,
    harvester: 1,
    upgrader: 1,
    builder: 0,
    transporter: 0,
    attacker: 0,
    healer: 0,
    claimer: 0
};

// ─── Body Builders ────────────────────────────────────────────────
// Optimized body configurations for each role.
// These can be overridden per-room based on available energy.

export const BODY_BUILDERS = {
    miner: {
        parts: ['work', 'work', 'carry', 'move'] as const,
        // Total energy cost: 100+100+50+50 = 300
        energyCost:
            constants.BODYPART_COST.work * 2 +
            constants.BODYPART_COST.carry +
            constants.BODYPART_COST.move
    },
    harvester: {
        parts: ['work', 'carry', 'carry', 'move'] as const,
        // Total energy cost: 100+50+50+50 = 250
        energyCost:
            constants.BODYPART_COST.work +
            constants.BODYPART_COST.carry * 2 +
            constants.BODYPART_COST.move
    },
    upgrader: {
        parts: ['work', 'work', 'carry', 'move'] as const,
        energyCost:
            constants.BODYPART_COST.work * 2 +
            constants.BODYPART_COST.carry +
            constants.BODYPART_COST.move
    },
    builder: {
        parts: ['work', 'work', 'carry', 'carry', 'move'] as const,
        energyCost:
            constants.BODYPART_COST.work * 2 +
            constants.BODYPART_COST.carry * 2 +
            constants.BODYPART_COST.move
    },
    transporter: {
        parts: ['carry', 'carry', 'move', 'move'] as const,
        energyCost: constants.BODYPART_COST.carry * 2 + constants.BODYPART_COST.move * 2
    },
    attacker: {
        parts: ['attack', 'attack', 'tough', 'move'] as const,
        energyCost:
            constants.BODYPART_COST.attack * 2 +
            constants.BODYPART_COST.tough +
            constants.BODYPART_COST.move
    },
    healer: {
        parts: ['heal', 'heal', 'move', 'move'] as const,
        energyCost: constants.BODYPART_COST.heal * 2 + constants.BODYPART_COST.move * 2
    },
    claimer: {
        parts: ['claim', 'move', 'move'] as const,
        energyCost: constants.BODYPART_COST.claim + constants.BODYPART_COST.move * 2
    }
} as const;

// ─── Room Defaults ────────────────────────────────────────────────
export const ROOM_DEFAULTS = {
    buildContainers: true,
    buildRoads: true,
    buildRamparts: true,
    buildTowers: true,
    containerSlots: 1,
    maxExtensions: 30 // cap at RCL 6 natural
} as const;

// ─── Memory ───────────────────────────────────────────────────────
export const MEMORY = {
    prefix: 'bot',
    creepCounter: 'creepCounter',
    roomData: 'rooms',
    global: 'bot'
} as const;
