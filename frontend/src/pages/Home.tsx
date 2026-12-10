import { useEffect, useState } from 'react';
import { RecipeCard, Spinner } from '@/components';
import { errorMessage, getPublicRecipes } from '@/data';
import type { Recipe } from '@/data';

type LoadResult = { recipes?: Recipe[]; error?: unknown };

const Home = () => {
  const [result, setResult] = useState<LoadResult>();

  useEffect(() => {
    let ignore = false;
    getPublicRecipes()
      .then(recipes => !ignore && setResult({ recipes }))
      .catch((error: unknown) => !ignore && setResult({ error }));
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <section className='space-y-6'>
      <h1 className='text-3xl font-bold'>Recipe Box</h1>

      {!result && <Spinner />}

      {result?.error !== undefined && <p className='text-error'>{errorMessage(result.error)}</p>}

      {result?.recipes?.length === 0 && <p>No public recipes yet.</p>}

      {result?.recipes && result.recipes.length > 0 && (
        <ul className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {result.recipes.map(recipe => (
            <li key={recipe.id} className='flex *:flex-1'>
              <RecipeCard recipe={recipe} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default Home;
