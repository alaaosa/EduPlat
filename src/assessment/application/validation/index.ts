import { duration } from 'node_modules/zod/v4/classic/iso.cjs';
import { z } from 'zod';

export const AttemptResultValidation = z.object({
  examId: z.number(),
  userId: z.number(),
  attemptId: z.number(),
  duration: z.number(),
});
