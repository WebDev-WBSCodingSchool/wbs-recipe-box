import { Link } from 'react-router';

const NotFound = () => (
  <section className='space-y-4'>
    <h1 className='text-3xl font-bold'>Page not found</h1>
    <Link to='/' className='btn btn-primary'>
      Back to the recipes
    </Link>
  </section>
);

export default NotFound;
