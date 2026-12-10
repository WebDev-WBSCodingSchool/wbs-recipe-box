import { Link, Outlet } from 'react-router';

const RootLayout = () => (
  <div className='container mx-auto px-4'>
    <nav className='navbar bg-base-100'>
      <Link to='/' className='btn btn-ghost text-xl'>
        Recipe Box
      </Link>
    </nav>
    <main className='py-6'>
      <Outlet />
    </main>
  </div>
);

export default RootLayout;
