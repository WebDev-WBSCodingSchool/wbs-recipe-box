import { model, Schema } from 'mongoose';
import { Recipe } from '../recipes/recipes.model.ts';
import { User } from '../users/users.model.ts';

// One document per saved pair of user and recipe.
const saveSchema = new Schema(
  {
    // Referencing the models (not their names) makes sure they are registered before populate.
    userId: { type: Schema.Types.ObjectId, ref: User, required: true },
    recipeId: { type: Schema.Types.ObjectId, ref: Recipe, required: true }
  },
  { timestamps: true, collection: 'saves' }
);

// A user can hold a recipe in their collection at most once.
saveSchema.index({ userId: 1, recipeId: 1 }, { unique: true });
// Lists a user's collection, newest save first.
saveSchema.index({ userId: 1, createdAt: -1 });

export const Save = model('Save', saveSchema);
