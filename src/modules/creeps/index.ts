import { CreepRole, isValidRole } from './roles';

// Import role handlers (implemented in Phase 2, Phase 4, and Phase 5)
import { minerLoop } from './roles/miner';
import { harvesterLoop } from './roles/harvester';
import { upgraderLoop } from './roles/upgrader';
import { builderLoop } from './roles/builder';
import { transporterLoop } from './roles/transporter';
import { claimerLoop } from './roles/claimer';

// ─── Creep Dispatcher ─────────────────────────────────────────────

/**
 * Dispatch all creeps to their role-specific behavior handlers.
 */
export const creepWorkers = () => {
    const roleHandlerMap: Record<CreepRole, (creep: Creep) => void> = {
        miner: minerLoop,
        harvester: harvesterLoop,
        upgrader: upgraderLoop,
        builder: builderLoop,
        transporter: transporterLoop,
        attacker: (creep: Creep) => {
            if (Game.tick % 100 === 0) {
                console.warn(
                    `[bot] Attacker role is not yet implemented — creep ${creep.name} is idle`
                );
            }
        },
        healer: (creep: Creep) => {
            if (Game.tick % 100 === 0) {
                console.warn(
                    `[bot] Healer role is not yet implemented — creep ${creep.name} is idle`
                );
            }
        },
        claimer: claimerLoop
    };

    // Process all creeps, grouped by role
    const allCreeps = Object.values(Game.creeps);
    for (const creep of allCreeps) {
        const role = (creep.memory as any)?.role;
        if (!isValidRole(role)) continue; // Skip creeps with unknown/corrupted roles
        const handler = roleHandlerMap[role];
        if (handler) {
            handler(creep);
        }
    }
};
