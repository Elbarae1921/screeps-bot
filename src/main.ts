import { cleanMemory } from './modules/utils/memory';
import { logRoomStatus } from './modules/utils/log';
import {
    spawnCreeps,
    respawnDeadCreeps,
    handleDyingCreeps,
    cleanupInactiveCreeps
} from './modules/creeps/lifecycle';
import { creepWorkers } from './modules/creeps';
import { roomMaintenance } from './modules/rooms/maintenance';

export const loop = () => {
    // 1. Clean stale memory and inactive creep references
    cleanMemory();
    cleanupInactiveCreeps();

    // 2. Respawn dead/missing creeps (before evaluating new spawns)
    respawnDeadCreeps();

    // 2.5. Spawn replacements for near-death creeps
    handleDyingCreeps();

    // 3. Evaluate needs and spawn creeps
    spawnCreeps();

    // 4. Execute creep behaviors
    creepWorkers();

    // 5. Room maintenance (ruins, roads, etc.)
    roomMaintenance();

    // 6. Log room status
    logRoomStatus();
};
