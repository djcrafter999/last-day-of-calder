import { defineClient } from '@flagstone-engine/client';
import { IdleLine, scheduleModule } from './shared.ts';

/** How long an idle line shows, rising and fading, over a townsperson's name. */
const IDLE_MS = 5000;

export const schedule = defineClient(scheduleModule, (ctx) => {
  ctx.on(IdleLine, ({ entity, text, floor }) => {
    const at = ctx.entity(entity)?.position;
    // A tile up, so the line starts above the name tag.
    if (at !== undefined) ctx.floatText({ x: at.x, y: at.y - 1, floor }, text, '#f3ead6', IDLE_MS);
  });
  return {};
});
