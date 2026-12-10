import type { Request, RequestHandler } from 'express';
import type { HydratedDocument, InferSchemaType } from 'mongoose';
import { Recipe } from '../recipes/recipes.model.ts';
import { Save } from './collection.model.ts';

type RecipeDocument = HydratedDocument<InferSchemaType<typeof Recipe.schema>>;

// requireAuth runs before every handler here, so req.user is set.
const currentUserId = (req: Request) => req.user!.id;

const isDuplicateKeyError = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;

export const getCollection: RequestHandler = async (req, res) => {
  const saves = await Save.find({ userId: currentUserId(req) })
    .sort({ createdAt: -1 })
    .populate<{ recipeId: RecipeDocument | null }>({
      path: 'recipeId',
      // Hides a recipe that left the catalogue even if its saves were not removed.
      match: { isPublic: true },
      populate: { path: 'owner', select: 'name' }
    });
  res.json(saves.flatMap(save => (save.recipeId ? [save.recipeId] : [])));
};

export const saveRecipe: RequestHandler<{ recipeId: string }> = async (req, res) => {
  const userId = currentUserId(req);
  const { recipeId } = req.params;

  const recipe = await Recipe.findById(recipeId);
  if (!recipe) throw new Error('Recipe not found', { cause: { status: 404 } });
  // Checked before visibility so the user's own private recipe gets 403, not 404.
  if (recipe.owner.equals(userId)) {
    throw new Error('You cannot save your own recipe', { cause: { status: 403 } });
  }
  if (!recipe.isPublic) throw new Error('Recipe not found', { cause: { status: 404 } });

  let status = 200;
  try {
    const result = await Save.updateOne(
      { userId, recipeId },
      { $setOnInsert: { userId, recipeId } },
      { upsert: true }
    );
    if (result.upsertedCount === 1) status = 201;
  } catch (error) {
    // A simultaneous save of the same pair won the insert: the recipe is saved either way.
    if (!isDuplicateKeyError(error)) throw error;
  }

  await recipe.populate('owner', 'name');
  res.status(status).json(recipe);
};

export const removeSavedRecipe: RequestHandler<{ recipeId: string }> = async (req, res) => {
  await Save.deleteOne({ userId: currentUserId(req), recipeId: req.params.recipeId });
  res.status(204).end();
};
