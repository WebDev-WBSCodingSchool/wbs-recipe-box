import { request } from './recipes.ts';
import type { Recipe } from './recipes.ts';

export const getCollection = () => request<Recipe[]>('/api/collection');

export const saveRecipe = (id: string) =>
  request<Recipe>(`/api/collection/${encodeURIComponent(id)}`, { method: 'POST' });

export const removeSavedRecipe = (id: string) =>
  request<void>(`/api/collection/${encodeURIComponent(id)}`, { method: 'DELETE' });
