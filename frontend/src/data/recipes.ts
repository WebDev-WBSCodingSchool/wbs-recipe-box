import type { z } from 'zod';
import type { recipeInputSchema } from './recipes.schemas.ts';

export type Ingredient = { name: string; quantity: number; unit?: string };

export type Recipe = {
  id: string;
  title: string;
  description: string;
  ingredients: Ingredient[];
  steps: string[];
  isPublic: boolean;
  owner: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
};

export type RecipeInput = z.output<typeof recipeInputSchema>;

const NETWORK_MESSAGE = 'Could not reach the server. Check your connection and try again.';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const readMessage = async (res: Response) => {
  try {
    const body: unknown = await res.json();
    if (body && typeof body === 'object' && 'message' in body && typeof body.message === 'string') {
      return body.message;
    }
  } catch {
    // Not JSON: fall through.
  }
  return undefined;
};

// Shared by the other data modules; not exported from data/index.ts.
export const request = async <T>(url: string, init?: RequestInit): Promise<T> => {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: init?.body ? { 'Content-Type': 'application/json', ...init.headers } : init?.headers
    });
  } catch (error) {
    if (error instanceof TypeError) throw new ApiError(0, NETWORK_MESSAGE);
    throw error;
  }

  if (!res.ok) {
    const message = await readMessage(res);
    // The API always answers errors as JSON { message }. Anything else came from something in
    // between, such as the dev proxy answering 502 while the API is down, so the API was not reached.
    if (message === undefined) throw new ApiError(0, NETWORK_MESSAGE);
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
};

export const getPublicRecipes = () => request<Recipe[]>('/api/recipes');

export const getMyRecipes = () => request<Recipe[]>('/api/recipes/mine');

export const getRecipe = (id: string) => request<Recipe>(`/api/recipes/${encodeURIComponent(id)}`);

export const createRecipe = (input: RecipeInput) =>
  request<Recipe>('/api/recipes', { method: 'POST', body: JSON.stringify(input) });

export const updateRecipe = (id: string, input: RecipeInput) =>
  request<Recipe>(`/api/recipes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input)
  });

export const deleteRecipe = (id: string) =>
  request<void>(`/api/recipes/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const errorMessage = (error: unknown) => {
  if (!(error instanceof ApiError)) return 'Something went wrong. Please try again.';
  switch (error.status) {
    case 401:
      return 'Your session has expired. Please sign in again.';
    case 403:
      return 'You can only change your own recipes';
    case 404:
      return 'Recipe not found';
    default:
      return error.message;
  }
};
