import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Spinner } from '@/components';
import {
  ApiError,
  authClient,
  createRecipe,
  errorMessage,
  getRecipe,
  recipeInputSchema,
  updateRecipe
} from '@/data';
import type { Recipe } from '@/data';

// Each row carries a client-only key so removing a middle row does not shift input state.
type IngredientRow = { key: string; name: string; quantity: string; unit: string };
type StepRow = { key: string; text: string };
type FormState = {
  title: string;
  description: string;
  ingredients: IngredientRow[];
  steps: StepRow[];
  isPublic: boolean;
};
// Field errors keyed by the issue path, e.g. "title" or "ingredients.1.quantity".
type FieldErrors = Record<string, string>;
type LoadState =
  | { status: 'loading' }
  | { status: 'loaded'; ownerId: string }
  | { status: 'failed'; error: unknown };

const newIngredient = (): IngredientRow => ({
  key: crypto.randomUUID(),
  name: '',
  quantity: '',
  unit: ''
});
const newStep = (): StepRow => ({ key: crypto.randomUUID(), text: '' });

const emptyForm = (): FormState => ({
  title: '',
  description: '',
  ingredients: [newIngredient()],
  steps: [newStep()],
  isPublic: false
});

const toForm = (recipe: Recipe): FormState => ({
  title: recipe.title,
  description: recipe.description,
  ingredients: recipe.ingredients.map(({ name, quantity, unit }) => ({
    key: crypto.randomUUID(),
    name,
    quantity: String(quantity),
    unit: unit ?? ''
  })),
  steps: recipe.steps.map(text => ({ key: crypto.randomUUID(), text })),
  isPublic: recipe.isPublic
});

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className='text-error text-sm mt-1'>{message}</p> : null;

const RecipeFormContent = ({ id }: { id?: string }) => {
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [load, setLoad] = useState<LoadState>(id ? { status: 'loading' } : { status: 'loaded', ownerId: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    let ignore = false;
    getRecipe(id)
      .then(recipe => {
        if (ignore) return;
        setForm(toForm(recipe));
        setLoad({ status: 'loaded', ownerId: recipe.owner.id });
      })
      .catch((error: unknown) => !ignore && setLoad({ status: 'failed', error }));
    return () => {
      ignore = true;
    };
  }, [id]);

  if (load.status === 'loading') return <Spinner />;

  if (load.status === 'failed') {
    const { error } = load;
    const notFound = error instanceof ApiError && (error.status === 404 || error.status === 400);
    return notFound ? (
      <section className='space-y-4'>
        <h1 className='text-3xl font-bold'>Recipe not found</h1>
        <Link to='/my-recipes' className='btn btn-primary'>
          Back to my recipes
        </Link>
      </section>
    ) : (
      <p className='text-error'>{errorMessage(error)}</p>
    );
  }

  if (id && load.ownerId !== session?.user.id) {
    return (
      <section className='space-y-4'>
        <h1 className='text-3xl font-bold'>You can only edit your own recipes</h1>
        <Link to={`/recipes/${id}`} className='btn btn-primary'>
          Back to the recipe
        </Link>
      </section>
    );
  }

  const update = (changes: Partial<FormState>) => setForm(prev => ({ ...prev, ...changes }));

  const updateIngredient = (key: string, changes: Partial<IngredientRow>) =>
    setForm(prev => ({
      ...prev,
      ingredients: prev.ingredients.map(row => (row.key === key ? { ...row, ...changes } : row))
    }));

  const updateStep = (key: string, text: string) =>
    setForm(prev => ({
      ...prev,
      steps: prev.steps.map(row => (row.key === key ? { ...row, text } : row))
    }));

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError('');

    const { data, error } = recipeInputSchema.safeParse({
      title: form.title,
      description: form.description,
      // An empty quantity becomes 0 and fails the "greater than zero" rule.
      ingredients: form.ingredients.map(({ name, quantity, unit }) => ({
        name,
        quantity: Number(quantity),
        unit
      })),
      steps: form.steps.map(row => row.text),
      isPublic: form.isPublic
    });

    if (error) {
      const errors: FieldErrors = {};
      for (const issue of error.issues) {
        const path = issue.path.join('.');
        errors[path] ??= issue.message;
      }
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const saved = id ? await updateRecipe(id, data) : await createRecipe(data);
      navigate(`/recipes/${saved.id}`);
    } catch (error) {
      setSubmitError(errorMessage(error));
      setSaving(false);
    }
  };

  return (
    <form className='mx-auto flex max-w-2xl flex-col gap-6' onSubmit={handleSubmit} noValidate>
      <h1 className='text-3xl font-bold'>{id ? 'Edit recipe' : 'New recipe'}</h1>

      <div>
        <label className='floating-label'>
          <span>Title</span>
          <input
            value={form.title}
            onChange={e => update({ title: e.target.value })}
            className={`input w-full ${fieldErrors.title ? 'input-error' : ''}`}
            placeholder='Title'
          />
        </label>
        <FieldError message={fieldErrors.title} />
      </div>

      <div>
        <label className='floating-label'>
          <span>Description</span>
          <textarea
            value={form.description}
            onChange={e => update({ description: e.target.value })}
            className='textarea w-full'
            placeholder='Description'
            rows={3}
          />
        </label>
        <FieldError message={fieldErrors.description} />
      </div>

      <fieldset className='space-y-3'>
        <legend className='text-xl font-semibold mb-2'>Ingredients</legend>
        {form.ingredients.map((row, index) => (
          <div key={row.key}>
            <div className='flex flex-wrap items-start gap-2'>
              <input
                value={row.name}
                onChange={e => updateIngredient(row.key, { name: e.target.value })}
                className={`input flex-1 min-w-40 ${fieldErrors[`ingredients.${index}.name`] ? 'input-error' : ''}`}
                placeholder='Ingredient'
                aria-label={`Ingredient ${index + 1} name`}
              />
              <input
                type='number'
                inputMode='decimal'
                min='0'
                step='any'
                value={row.quantity}
                onChange={e => updateIngredient(row.key, { quantity: e.target.value })}
                className={`input w-28 ${fieldErrors[`ingredients.${index}.quantity`] ? 'input-error' : ''}`}
                placeholder='Quantity'
                aria-label={`Ingredient ${index + 1} quantity`}
              />
              <input
                value={row.unit}
                onChange={e => updateIngredient(row.key, { unit: e.target.value })}
                className='input w-28'
                placeholder='Unit'
                aria-label={`Ingredient ${index + 1} unit`}
              />
              <button
                type='button'
                className='btn btn-ghost'
                onClick={() => update({ ingredients: form.ingredients.filter(r => r.key !== row.key) })}
                disabled={form.ingredients.length === 1}
                aria-label={`Remove ingredient ${index + 1}`}
              >
                Remove
              </button>
            </div>
            <FieldError message={fieldErrors[`ingredients.${index}.name`]} />
            <FieldError message={fieldErrors[`ingredients.${index}.quantity`]} />
            <FieldError message={fieldErrors[`ingredients.${index}.unit`]} />
          </div>
        ))}
        <FieldError message={fieldErrors.ingredients} />
        <button
          type='button'
          className='btn btn-sm'
          onClick={() => update({ ingredients: [...form.ingredients, newIngredient()] })}
        >
          Add ingredient
        </button>
      </fieldset>

      <fieldset className='space-y-3'>
        <legend className='text-xl font-semibold mb-2'>Steps</legend>
        {form.steps.map((row, index) => (
          <div key={row.key}>
            <div className='flex items-start gap-2'>
              <span className='mt-2 w-6 text-right'>{index + 1}.</span>
              <textarea
                value={row.text}
                onChange={e => updateStep(row.key, e.target.value)}
                className={`textarea flex-1 ${fieldErrors[`steps.${index}`] ? 'textarea-error' : ''}`}
                placeholder='Describe this step'
                aria-label={`Step ${index + 1}`}
                rows={2}
              />
              <button
                type='button'
                className='btn btn-ghost'
                onClick={() => update({ steps: form.steps.filter(r => r.key !== row.key) })}
                disabled={form.steps.length === 1}
                aria-label={`Remove step ${index + 1}`}
              >
                Remove
              </button>
            </div>
            <FieldError message={fieldErrors[`steps.${index}`]} />
          </div>
        ))}
        <FieldError message={fieldErrors.steps} />
        <button
          type='button'
          className='btn btn-sm'
          onClick={() => update({ steps: [...form.steps, newStep()] })}
        >
          Add step
        </button>
      </fieldset>

      <label className='flex items-center gap-3'>
        <input
          type='checkbox'
          className='toggle toggle-success'
          checked={form.isPublic}
          onChange={e => update({ isPublic: e.target.checked })}
        />
        <span>Public: anyone with the link can see this recipe</span>
      </label>

      {submitError && <p className='text-error whitespace-pre-line'>{submitError}</p>}

      <div className='flex gap-2'>
        <button className='btn btn-primary' disabled={saving}>
          {id ? 'Save changes' : 'Create recipe'}
        </button>
        <Link to={id ? `/recipes/${id}` : '/my-recipes'} className='btn btn-ghost'>
          Cancel
        </Link>
      </div>
    </form>
  );
};

// Keyed by id so moving between /my-recipes/new and an edit URL starts with fresh state.
const RecipeForm = () => {
  const { id } = useParams();
  return <RecipeFormContent key={id ?? 'new'} id={id} />;
};

export default RecipeForm;
