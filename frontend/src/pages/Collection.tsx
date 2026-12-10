import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Spinner } from '@/components';
import { errorMessage, getCollection, removeSavedRecipe } from '@/data';
import type { Recipe } from '@/data';

type LoadResult = { recipes?: Recipe[]; error?: unknown };

const Collection = () => {
  const [result, setResult] = useState<LoadResult>();
  const [removingId, setRemovingId] = useState<string>();
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let ignore = false;
    getCollection()
      .then(recipes => !ignore && setResult({ recipes }))
      .catch((error: unknown) => !ignore && setResult({ error }));
    return () => {
      ignore = true;
    };
  }, []);

  const handleRemove = async (id: string) => {
    setActionError('');
    setRemovingId(id);
    try {
      await removeSavedRecipe(id);
      setResult(current => ({ recipes: current?.recipes?.filter(recipe => recipe.id !== id) }));
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setRemovingId(undefined);
    }
  };

  return (
    <section className='space-y-6'>
      <h1 className='text-3xl font-bold'>My collection</h1>

      {!result && <Spinner />}

      {result?.error !== undefined && <p className='text-error'>{errorMessage(result.error)}</p>}

      {actionError && <p className='text-error'>{actionError}</p>}

      {result?.recipes?.length === 0 && (
        <div className='space-y-2'>
          <p>You have no saved recipes yet.</p>
          <Link to='/' className='link link-primary'>
            Browse the recipes
          </Link>
        </div>
      )}

      {result?.recipes && result.recipes.length > 0 && (
        <ul className='divide-y divide-base-300'>
          {result.recipes.map(recipe => (
            <li key={recipe.id} className='flex items-center justify-between gap-3 py-3'>
              <div>
                <Link to={`/recipes/${recipe.id}`} className='link link-hover text-lg font-medium'>
                  {recipe.title}
                </Link>
                <p className='text-sm text-base-content/70'>by {recipe.owner.name}</p>
              </div>
              <button
                className='btn btn-sm'
                onClick={() => handleRemove(recipe.id)}
                disabled={removingId === recipe.id}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default Collection;
