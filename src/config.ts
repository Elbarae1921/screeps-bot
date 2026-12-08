export type BodyPart =
    | 'work'
    | 'move'
    | 'attack'
    | 'carry'
    | 'heal'
    | 'ranged_attack'
    | 'tough'
    | 'claim';

// ─── Config Type ──────────────────────────────────────────────────

export interface Config {
    /** Role priority (higher = spawned first) */
    rolePriorities: Record<string, number>;
    /** Default creep counts per room */
    defaultCreepCounts: Record<string, number>;
    /** Room configs with per-room overrides */
    roomConfigs: Array<{ room: string; counts?: Record<string, number> }>;
    /** Energy reserved as safety buffer during spawning */
    energyBuffer: number;
    /** Ticks before death at which we spawn a replacement */
    creepDeathThreshold: number;
    /** Construction site build priority (higher = more important) */
    buildPriority: Record<string, number>;
    /** Damaged structure repair priority (higher = more important) */
    repairPriority: Record<string, number>;
    /** Spawn energy ratio threshold to consider room has surplus */
    surplusThreshold: number;
    /** Terminal energy amount that counts as meaningful surplus */
    terminalSurplusThreshold: number;
    /** Energy balance below which a room is considered in deficit */
    deficitBalanceThreshold: number;
    /** Absolute energy below which a room is considered in deficit */
    deficitEnergyThreshold: number;
    /** Room defaults */
    roomDefaults: {
        buildContainers: boolean;
        buildRoads: boolean;
        buildRamparts: boolean;
        buildTowers: boolean;
        containerSlots: number;
        maxExtensions: number;
    };
    /** Memory settings */
    memory: {
        prefix: string;
        creepCounter: string;
        roomData: string;
        global: string;
    };
    /** Spawn sign settings */
    spawnSign: {
        sign: boolean;
        color: ColorConstant | number;
    };
    /** Visualization settings */
    visualize: {
        overlay: boolean;
        overlayFrequency: number;
        overlayPrimaryRoomOnly: boolean;
    };
    /** Logging settings */
    logging: {
        verbose: boolean;
        logCreepStats: boolean;
        logTickCounter: boolean;
        logMemoryStats: boolean;
        creepStatsFrequency: number;
    };
}

// ─── Default Config ───────────────────────────────────────────────

export const DEFAULT_CONFIG: Config = {
    rolePriorities: {
        miner: 100,
        harvester: 90,
        upgrader: 80,
        builder: 70,
        transporter: 60,
        attacker: 50,
        healer: 40,
        claimer: 30
    },
    defaultCreepCounts: {
        miner: 1,
        harvester: 1,
        upgrader: 1,
        builder: 0,
        transporter: 0,
        attacker: 0,
        healer: 0,
        claimer: 0
    },
    roomConfigs: [] as Array<{ room: string; counts?: Record<string, number> }>,
    energyBuffer: 500,
    creepDeathThreshold: 100,
    buildPriority: {
        [STRUCTURE_SPAWN]: 100,
        [STRUCTURE_EXTENSION]: 90,
        [STRUCTURE_CONTAINER]: 80,
        [STRUCTURE_ROAD]: 70,
        [STRUCTURE_WALL]: 50,
        [STRUCTURE_RAMPART]: 45,
        [STRUCTURE_TOWER]: 40,
        [STRUCTURE_LINK]: 35,
        [STRUCTURE_OBSERVER]: 30,
        [STRUCTURE_STORAGE]: 25,
        [STRUCTURE_EXTRACTOR]: 20,
        [STRUCTURE_LAB]: 15
    },
    repairPriority: {
        [STRUCTURE_EXTENSION]: 100,
        [STRUCTURE_SPAWN]: 90,
        [STRUCTURE_TOWER]: 80,
        [STRUCTURE_CONTAINER]: 70,
        [STRUCTURE_LINK]: 60,
        [STRUCTURE_ROAD]: 50,
        [STRUCTURE_OBSERVER]: 40,
        [STRUCTURE_STORAGE]: 35,
        [STRUCTURE_EXTRACTOR]: 30,
        [STRUCTURE_LAB]: 25,
        [STRUCTURE_WALL]: 20
    },
    surplusThreshold: 0.8,
    terminalSurplusThreshold: 1000,
    deficitBalanceThreshold: -500,
    deficitEnergyThreshold: 100,
    roomDefaults: {
        buildContainers: true,
        buildRoads: true,
        buildRamparts: true,
        buildTowers: true,
        containerSlots: 1,
        maxExtensions: 30
    },
    memory: {
        prefix: 'bot',
        creepCounter: 'creepCounter',
        roomData: 'rooms',
        global: 'bot'
    },
    spawnSign: {
        sign: true,
        color: COLOR_CYAN as ColorConstant
    },
    visualize: {
        overlay: true,
        overlayFrequency: 10,
        overlayPrimaryRoomOnly: false
    },
    logging: {
        verbose: false,
        logCreepStats: true,
        logTickCounter: true,
        logMemoryStats: true,
        creepStatsFrequency: 10
    }
};

// ─── Export for Backwards Compatibility ───────────────────────────

/** Role priority — higher = spawned first */
export const ROLE_PRIORITY = DEFAULT_CONFIG.rolePriorities;

/** Default creep counts per room */
export const DEFAULT_CREEP_COUNTS = DEFAULT_CONFIG.defaultCreepCounts;

/** Room configs with per-room overrides */
export const ROOM_CONFIGS = DEFAULT_CONFIG.roomConfigs;

/** Room defaults */
export const ROOM_DEFAULTS = DEFAULT_CONFIG.roomDefaults;

/** Memory settings */
export const MEMORY = DEFAULT_CONFIG.memory;

// ─── Room Config Resolution ───────────────────────────────────────

/**
 * Get creep counts for a specific room, merging defaults with overrides.
 * Returns a new merged object only when a room override exists;
 * otherwise returns a reference to the default counts to avoid GC pressure.
 */
export const getRoomCreepCounts = (roomName: string): Record<string, number> => {
    const roomConfig = DEFAULT_CONFIG.roomConfigs.find(c => c.room === roomName);
    if (!roomConfig?.counts) {
        // No override — return reference to defaults directly
        return DEFAULT_CONFIG.defaultCreepCounts;
    }

    // Merge defaults with room-specific override
    return { ...DEFAULT_CONFIG.defaultCreepCounts, ...roomConfig.counts };
};

/**
 * Get the full config object for a specific room.
 */
export const getRoomConfig = (roomName: string): Config & { roomName: string } => {
    return {
        ...DEFAULT_CONFIG,
        roomName
    };
};
