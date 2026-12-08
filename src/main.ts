import { cleanMemory } from './modules/utils/memory';
import { logRoomStatus, runVisualizationChecks } from './modules/utils/log';
import {
    spawnCreeps,
    respawnDeadCreeps,
    handleDyingCreeps,
    cleanupInactiveCreeps
} from './modules/creeps/lifecycle';
import { creepWorkers } from './modules/creeps';
import { roomMaintenance } from './modules/rooms/maintenance';
import { evaluateAllRooms } from './modules/rooms/evaluate';

export const loop = () => {
    // 1. Clean stale memory and inactive creep references
    cleanMemory();
    cleanupInactiveCreeps();

    // 2. Evaluate room status for multi-room awareness (cached for this tick)
    const roomStatuses = evaluateAllRooms();

    // 3. Respawn dead/missing creeps (before evaluating new spawns)
    respawnDeadCreeps();

    // 3.5. Spawn replacements for near-death creeps
    handleDyingCreeps();

    // 4. Evaluate needs and spawn creeps
    spawnCreeps();

    // 5. Execute creep behaviors
    creepWorkers();

    // 6. Room maintenance (ruins, roads, etc.)
    roomMaintenance();

    // 7. Log room status (uses cached room statuses)
    logRoomStatus(roomStatuses);

    // 8. Run visualization checks (overlays, creep stats, tick counter)
    runVisualizationChecks(roomStatuses);
};
