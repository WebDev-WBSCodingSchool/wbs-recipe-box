import type { Request, RequestHandler } from 'express';
import type { Types } from 'mongoose';
import { Save } from '../collection/collection.model.ts';
import { Recipe } from './recipes.model.ts';
import type { RecipeInput } from './recipes.schemas.ts';

type PopulatedOwner = { owner: { _id: Types.ObjectId; name: string } };

const notFound = () => new Error('Recipe not found', { cause: { status: 404 } });

// requireAuth runs before every handler that calls this, so req.user is set.
const currentUserId = (req: Request) => req.user!.id;

export const getMyRecipes: RequestHandler = async (req, res) => {
  const recipes = await Recipe.find({ owner: currentUserId(req) })
    .sort({ createdAt: -1 })
    .populate('owner', 'name');
  res.json(recipes);
};

export const getPublicRecipes: RequestHandler = async (_req, res) => {
  const recipes = await Recipe.find({ isPublic: true })
    .sort({ createdAt: -1 })
    .populate('owner', 'name');
  res.json(recipes);
};

export const createRecipe: RequestHandler = async (req, res) => {
  const input = req.body as RecipeInput;
  const recipe = await Recipe.create({ ...input, owner: currentUserId(req) });
  await recipe.populate('owner', 'name');
  res.status(201).json(recipe);
};

export const getRecipe: RequestHandler<{ id: string }> = async (req, res) => {
  const recipe = await Recipe.findById(req.params.id).populate<PopulatedOwner>('owner', 'name');
  if (!recipe) throw notFound();
  const isOwner = req.user !== undefined && recipe.owner._id.equals(req.user.id);
  if (!recipe.isPublic && !isOwner) throw notFound();
  res.json(recipe);
};

const findOwnRecipe = async (req: Request<{ id: string }>) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) throw notFound();
  if (!recipe.owner.equals(currentUserId(req))) {
    throw new Error('You can only change your own recipes', { cause: { status: 403 } });
  }
  return recipe;
};

export const updateRecipe: RequestHandler<{ id: string }> = async (req, res) => {
  const recipe = await findOwnRecipe(req);
  const { title, description, ingredients, steps, isPublic } = req.body as RecipeInput;
  recipe.set({ title, description, ingredients, steps, isPublic });
  await recipe.save();
  // A recipe that leaves the catalogue leaves every collection, and is not restored if made public again.
  if (!recipe.isPublic) await Save.deleteMany({ recipeId: recipe._id });
  await recipe.populate('owner', 'name');
  res.json(recipe);
};

export const deleteRecipe: RequestHandler<{ id: string }> = async (req, res) => {
  const recipe = await findOwnRecipe(req);
  await recipe.deleteOne();
  await Save.deleteMany({ recipeId: recipe._id });
  res.status(204).end();
};
