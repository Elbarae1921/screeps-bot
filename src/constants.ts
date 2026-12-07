// ─── Body Part Costs ───────────────────────────────────────────────
export const BODYPART_COST = {
    move: 50,
    work: 100,
    attack: 80,
    carry: 50,
    heal: 250,
    ranged_attack: 150,
    tough: 10,
    claim: 600
} as const;

// ─── Creep Mechanics ──────────────────────────────────────────────
export const CARRY_CAPACITY = 50;
export const CREEP_SPAWN_TIME = 3; // ticks per body part
export const CREEP_LIFE_TIME = 1500;
export const CREEP_CLAIM_LIFE_TIME = 500;
export const CREEP_CORPSE_RATE = 0.2;
export const CREEP_CORPSE_RATE_TOMBSTONE = 0.5;

// ─── Energy & Regen ───────────────────────────────────────────────
export const ENERGY_REGEN_TIME = 300;
export const ENERGY_DECAY = 1000;

// ─── Action Powers ────────────────────────────────────────────────
export const HARVEST_POWER = 2; // energy/tick per WORK
export const UPGRADE_CONTROLLER_POWER = 1; // point/tick per WORK
export const BUILD_POWER = 5; // structure points/tick per WORK
export const REPAIR_POWER = 100; // hits/tick per WORK
export const DISMANTLE_POWER = 50; // hits/tick per WORK
export const ATTACK_POWER = 30; // hits/tick
export const RANGED_ATTACK_POWER = 10; // hits/tick
export const HEAL_POWER = 12; // hits/tick (short range)
export const HEAL_POWER_LONG = 4; // hits/tick (long range)
export const REPAIR_COST = 0.01; // energy per hit repaired
export const DISMANTLE_COST = 0.005; // energy per hit dismantled

// ─── Construction Costs ───────────────────────────────────────────
export const STRUCTURE_COST = {
    spawn: 15000,
    extension: 3000,
    road: 300,
    constructedWall: 1, // cost per hit
    rampart: 1, // cost per hit
    container: 5000,
    link: 5000,
    storage: 30000,
    tower: 5000,
    observer: 8000,
    powerSpawn: 100000,
    extractor: 5000,
    lab: 50000,
    terminal: 100000,
    nuker: 100000
} as const;

// ─── Spawn / Extension Capacity by RCL ────────────────────────────
export const SPAWN_COUNT = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 2, 8: 3 } as const;
export const EXTENSION_CAPACITY = {
    2: 50,
    3: 50,
    4: 50,
    5: 50,
    6: 50,
    7: 100,
    8: 200
} as const;

// ─── Controller Upgrade Costs ─────────────────────────────────────
// Cumulative energy needed to reach each controller level
export const CONTROLLER_LEVEL_COST: Record<number, number> = {
    2: 45000,
    3: 180000,
    4: 585000,
    5: 1800000,
    6: 5445000,
    7: 16380000,
    8: 27315000
};

// ─── Max Body Parts ───────────────────────────────────────────────
export const MAX_BODY_PARTS = 50;
