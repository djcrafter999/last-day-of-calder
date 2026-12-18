import { defineClient } from '@flagstone-engine/client';
import { loopModule } from './shared.ts';

export const loop = defineClient(loopModule, () => ({}));
