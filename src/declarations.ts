/// <reference types="@types/screeps" />

import { BodyPart } from './config';

// ─── SpawnOptions type (extends @types/screeps with missing sign and color properties) ──

/**
 * Spawn options that include the `sign` and `color` properties
 * supported by Screeps but missing from `@types/screeps`.
 */
export type SpawnOptions = Parameters<StructureSpawn['spawnCreep']>[2] & {
    sign?: boolean;
    color?: ColorConstant | number;
};

// ─── Bot Memory Types ─────────────────────────────────────────────

export interface CreepMemory {
    name?: string;
    role: string;
    target?: string;
    source?: string;
    tick?: number;
    [key: string]: unknown;
}

declare global {
    // Bot-specific global memory properties
    interface Memory {
        creepCounter?: number;
    }

    interface RoomMemory {
        recoveredStructures?: Record<string, string>;

        // Multi-room tracking
        knownRooms?: string[];
        energyBalance?: number;
        economyHealth?: number;
        status?: 'unclaimed' | 'claimed' | 'active';
        controllerLevel?: number;
        terminalEnergy?: number;
        hasTerminal?: boolean;
    }

    // ─── Ensure tick is available on Game (World feature) ─────────
    interface Game {
        tick: number;
    }

    // ─── Custom Property Shorthands on Creep ──────────────────────
    interface Creep {
        bodyParts: { type: BodyPart; amount: number }[];
        hasBodyPart: (type: BodyPart) => boolean;
        hasAllBodyParts: (types: BodyPart[]) => boolean;
        freeCapacity: number;
        usedCapacity: number;
    }
}

export {};
