import { Router } from 'express';
import { validateParams } from '#middleware';
import { requireAuth } from '../auth/auth.middleware.ts';
import { getCollection, removeSavedRecipe, saveRecipe } from './collection.controller.ts';
import { collectionParamsSchema } from './collection.schemas.ts';

const collectionRouter = Router();

// Authentication runs before validation so a signed-out request gets 401, never 400.
collectionRouter.get('/', requireAuth, getCollection);
collectionRouter.post('/:recipeId', requireAuth, validateParams(collectionParamsSchema), saveRecipe);
collectionRouter.delete(
  '/:recipeId',
  requireAuth,
  validateParams(collectionParamsSchema),
  removeSavedRecipe
);

export default collectionRouter;
