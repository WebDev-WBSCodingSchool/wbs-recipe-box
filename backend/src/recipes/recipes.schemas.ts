import { z } from 'zod';

// Mirrored by frontend/src/data/recipes.schemas.ts: keep the rules and messages in step.

export const ingredientSchema = z.object({
  name: z.string().trim().min(1, 'Ingredient name is required'),
  quantity: z.number('Quantity must be a number').positive('Quantity must be greater than zero'),
  unit: z
    .string()
    .trim()
    .optional()
    .transform(unit => unit || undefined)
});

export const recipeInputSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().default(''),
  ingredients: z.array(ingredientSchema).min(1, 'Add at least one ingredient'),
  steps: z.array(z.string().trim().min(1, 'Steps cannot be empty')).min(1, 'Add at least one step'),
  isPublic: z.boolean().default(false)
});

export const recipeParamsSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid recipe id')
});

export type RecipeInput = z.infer<typeof recipeInputSchema>;
