import { CreepRole } from './roles';

// Import role handlers (stubs — implemented in later steps)
import { minerLoop } from './roles/miner';

// ─── Creep Dispatcher ─────────────────────────────────────────────

/**
 * Dispatch all creeps to their role-specific behavior handlers.
 */
export const creepWorkers = () => {
    const roleHandlerMap: Record<CreepRole, (creep: Creep) => void> = {
        miner: minerLoop,
        harvester: () => {
            /* Step 5: implement harvester */
        },
        upgrader: () => {
            /* Step 9: implement upgrader */
        },
        builder: () => {
            /* Step 10: implement builder */
        },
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
