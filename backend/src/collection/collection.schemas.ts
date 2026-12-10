import { z } from 'zod';

export const collectionParamsSchema = z.object({
  recipeId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid recipe id')
});
