import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Spinner, VisibilityBadge } from '@/components';
import {
  ApiError,
  authClient,
  deleteRecipe,
  errorMessage,
  getCollection,
  getRecipe,
  removeSavedRecipe,
  saveRecipe
} from '@/data';
import type { Recipe } from '@/data';

type LoadResult = { id: string; recipe?: Recipe; error?: unknown };
// Whether the recipe is in the collection, for one viewer and recipe ("<user id>:<recipe id>").
type SavedState = { key: string; saved: boolean };

const isNotFound = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 400);

const RecipeDetail = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [result, setResult] = useState<LoadResult>();
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [savedState, setSavedState] = useState<SavedState>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let ignore = false;
    getRecipe(id)
      .then(recipe => !ignore && setResult({ id, recipe }))
      .catch((error: unknown) => !ignore && setResult({ id, error }));
    return () => {
      ignore = true;
    };
  }, [id]);

  // Save and Remove are for signed-in users who do not own the recipe.
  const loadedRecipe = result?.id === id ? result.recipe : undefined;
  const viewerId = sessionPending ? undefined : session?.user.id;
  const canSave = viewerId !== undefined && loadedRecipe !== undefined && loadedRecipe.owner.id !== viewerId;
  const savedKey = `${viewerId}:${id}`;

  useEffect(() => {
    if (!canSave) return;
    let ignore = false;
    getCollection()
      .then(recipes => {
        if (!ignore) setSavedState({ key: savedKey, saved: recipes.some(saved => saved.id === id) });
      })
      .catch((error: unknown) => !ignore && setActionError(errorMessage(error)));
    return () => {
      ignore = true;
    };
  }, [canSave, savedKey, id]);

  // A result for another id is stale: show the spinner until this id has loaded.
  if (!result || result.id !== id) return <Spinner />;

  if (isNotFound(result.error)) {
    return (
      <section className='space-y-4'>
        <h1 className='text-3xl font-bold'>Recipe not found</h1>
        <Link to='/' className='btn btn-primary'>
          Back to the recipes
        </Link>
      </section>
    );
  }

  if (!result.recipe) return <p className='text-error'>{errorMessage(result.error)}</p>;

  const { recipe } = result;
  const isOwner = session?.user.id === recipe.owner.id;

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${recipe.title}"? This cannot be undone.`)) return;
    setActionError('');
    setDeleting(true);
    try {
      await deleteRecipe(recipe.id);
      navigate('/my-recipes');
    } catch (error) {
      setActionError(errorMessage(error));
      setDeleting(false);
    }
  };

  // Unknown until the collection has loaded for this viewer and recipe: no button is shown until then.
  const isSaved = canSave && savedState?.key === savedKey ? savedState.saved : undefined;

  const handleToggleSave = async () => {
    setActionError('');
    setSaving(true);
    try {
      if (isSaved) await removeSavedRecipe(recipe.id);
      else await saveRecipe(recipe.id);
      // The label only flips once the request has succeeded.
      setSavedState({ key: savedKey, saved: !isSaved });
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className='space-y-6'>
      <header className='space-y-2'>
        <div className='flex flex-wrap items-center gap-3'>
          <h1 className='text-3xl font-bold'>{recipe.title}</h1>
          {isOwner && <VisibilityBadge isPublic={recipe.isPublic} />}
        </div>
        <p className='text-base-content/70'>By {recipe.owner.name}</p>
        {recipe.description && <p>{recipe.description}</p>}
        {isOwner && (
          <div className='flex gap-2'>
            <Link to={`/my-recipes/${recipe.id}/edit`} className='btn btn-sm'>
              Edit
            </Link>
            <button className='btn btn-sm btn-error' onClick={handleDelete} disabled={deleting}>
              Delete
            </button>
          </div>
        )}
        {isSaved !== undefined && (
          <button
            className={`btn btn-sm ${isSaved ? '' : 'btn-primary'}`}
            onClick={handleToggleSave}
            disabled={saving}
          >
            {isSaved ? 'Remove' : 'Save'}
          </button>
        )}
        {actionError && <p className='text-error'>{actionError}</p>}
      </header>

      <section className='space-y-2'>
        <h2 className='text-xl font-semibold'>Ingredients</h2>
        <ul className='list-disc pl-6'>
          {recipe.ingredients.map((ingredient, index) => (
            <li key={index}>
              {ingredient.quantity} {ingredient.unit} {ingredient.name}
            </li>
          ))}
        </ul>
      </section>

      <section className='space-y-2'>
        <h2 className='text-xl font-semibold'>Steps</h2>
        <ol className='list-decimal pl-6 space-y-1'>
          {recipe.steps.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      </section>
    </article>
  );
};

export default RecipeDetail;
