import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Spinner, VisibilityBadge } from '@/components';
import { errorMessage, getMyRecipes } from '@/data';
import type { Recipe } from '@/data';

type LoadResult = { recipes?: Recipe[]; error?: unknown };

const MyRecipes = () => {
  const [result, setResult] = useState<LoadResult>();

  useEffect(() => {
    let ignore = false;
    getMyRecipes()
      .then(recipes => !ignore && setResult({ recipes }))
      .catch((error: unknown) => !ignore && setResult({ error }));
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <section className='space-y-6'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <h1 className='text-3xl font-bold'>My recipes</h1>
        <Link to='/my-recipes/new' className='btn btn-primary'>
          New recipe
        </Link>
      </div>

      {!result && <Spinner />}

      {result?.error !== undefined && <p className='text-error'>{errorMessage(result.error)}</p>}

      {result?.recipes?.length === 0 && (
        <div className='space-y-2'>
          <p>You have no recipes yet.</p>
          <Link to='/my-recipes/new' className='link link-primary'>
            Write your first recipe
          </Link>
        </div>
      )}

      {result?.recipes && result.recipes.length > 0 && (
        <ul className='divide-y divide-base-300'>
          {result.recipes.map(recipe => (
            <li key={recipe.id} className='flex items-center justify-between gap-3 py-3'>
              <Link to={`/recipes/${recipe.id}`} className='link link-hover text-lg font-medium'>
                {recipe.title}
              </Link>
              <VisibilityBadge isPublic={recipe.isPublic} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default MyRecipes;
