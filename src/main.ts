import { cleanMemory } from './modules/utils/memory';
import { logRoomStatus } from './modules/utils/log';
import { spawnCreeps } from './modules/creeps/lifecycle';
import { creepWorkers } from './modules/creeps';
import { roomMaintenance } from './modules/rooms/maintenance';

export const loop = () => {
    // 1. Clean stale memory
    cleanMemory();

    // 2. Evaluate needs and spawn creeps
    spawnCreeps();

    // 3. Execute creep behaviors
    creepWorkers();

    // 4. Room maintenance (ruins, roads, etc.)
    roomMaintenance();

    // 5. Log room status
    logRoomStatus();
};
