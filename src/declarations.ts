/// <reference types="@types/screeps" />

import { BodyPart } from './config';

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

    // ─── Custom Property Shorthands on Room ───────────────────────
    interface Room {
        containers: RoomPosition[];
        roadPositions: Set<RoomPosition>;
    }

    // ─── Custom Property Shorthands on Structure ──────────────────
    interface Structure {
        isDamaged: boolean;
    }

    // ─── Extend SpawnOptions with missing Screeps options ─────────
    interface SpawnOptions {
        color?: ColorConstant;
        sign?: boolean;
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
