import { CreepRole } from './roles';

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
        attacker: () => {
            /* Phase 5: implement attacker */
        },
        healer: () => {
            /* Phase 5: implement healer */
        },
        claimer: claimerLoop
    };

    // Process all creeps, grouped by role
    const allCreeps = Object.values(Game.creeps);
    for (const creep of allCreeps) {
        const role = (creep.memory as any)?.role as CreepRole;
        const handler = roleHandlerMap[role];
        if (handler) {
            handler(creep);
        }
    }
};
