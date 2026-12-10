import { Router } from 'express';
import { validateBody, validateParams } from '#middleware';
import { optionalAuth, requireAuth } from '../auth/auth.middleware.ts';
import {
  createRecipe,
  deleteRecipe,
  getMyRecipes,
  getPublicRecipes,
  getRecipe,
  updateRecipe
} from './recipes.controller.ts';
import { recipeInputSchema, recipeParamsSchema } from './recipes.schemas.ts';

const recipesRouter = Router();

// Authentication runs before validation so a signed-out request gets 401, never 400.
// /mine is declared before /:id so it is never read as an id.
// The catalogue is the same for everyone, so it needs no authentication.
recipesRouter.get('/', getPublicRecipes);
recipesRouter.get('/mine', requireAuth, getMyRecipes);
recipesRouter.post('/', requireAuth, validateBody(recipeInputSchema), createRecipe);
recipesRouter.get('/:id', optionalAuth, validateParams(recipeParamsSchema), getRecipe);
recipesRouter.put(
  '/:id',
  requireAuth,
  validateParams(recipeParamsSchema),
  validateBody(recipeInputSchema),
  updateRecipe
);
recipesRouter.delete('/:id', requireAuth, validateParams(recipeParamsSchema), deleteRecipe);

export default recipesRouter;
