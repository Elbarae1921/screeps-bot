import { CreepRole } from './roles';

// Import role handlers (implemented in Phase 2 and Phase 4)
import { minerLoop } from './roles/miner';
import { harvesterLoop } from './roles/harvester';
import { upgraderLoop } from './roles/upgrader';
import { builderLoop } from './roles/builder';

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
        transporter: () => {
            /* Step 12: implement transporter */
        },
        attacker: () => {
            /* Phase 5: implement attacker */
        },
        healer: () => {
            /* Phase 5: implement healer */
        },
        claimer: () => {
            /* Phase 5: implement claimer */
        }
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
