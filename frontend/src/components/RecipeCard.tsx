import { Link } from 'react-router';
import type { Recipe } from '@/data';

const RecipeCard = ({ recipe }: { recipe: Recipe }) => (
  <Link
    to={`/recipes/${recipe.id}`}
    className='card bg-base-100 shadow-sm transition-shadow hover:shadow-md'
  >
    <div className='card-body'>
      <h2 className='card-title'>{recipe.title}</h2>
      {recipe.description && <p className='line-clamp-3'>{recipe.description}</p>}
      <p className='text-sm text-base-content/60'>by {recipe.owner.name}</p>
    </div>
  </Link>
);

export default RecipeCard;
