import { defineClient } from '@flagstone-engine/client';
import { scheduleModule } from './shared.ts';

export const schedule = defineClient(scheduleModule, () => ({}));
