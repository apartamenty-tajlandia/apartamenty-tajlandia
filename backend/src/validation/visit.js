import { z } from 'zod';
import { slug } from './common.js';

export const visitSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('site') }),
  z.object({ kind: z.literal('apartment'), slug }),
]);
