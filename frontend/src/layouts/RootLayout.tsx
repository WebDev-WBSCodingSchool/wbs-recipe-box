import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { authClient } from '@/data';

const RootLayout = () => {
  const navigate = useNavigate();
  const { data: session, isPending } = authClient.useSession();

  const handleSignOut = async () => {
    await authClient.signOut();
    navigate('/');
  };

  return (
    <div className='container mx-auto px-4'>
      <nav className='navbar bg-base-100 gap-2'>
        <div className='flex-1'>
          <Link to='/' className='btn btn-ghost text-xl'>
            Recipe Box
          </Link>
        </div>
        {!isPending && session && (
          <>
            <NavLink to='/my-recipes' className='btn btn-ghost'>
              My recipes
            </NavLink>
            <NavLink to='/collection' className='btn btn-ghost'>
              My collection
            </NavLink>
            <span className='hidden sm:inline'>{session.user.name}</span>
            <button className='btn btn-ghost' onClick={handleSignOut}>
              Sign out
            </button>
          </>
        )}
        {!isPending && !session && (
          <>
            <NavLink to='/login' className='btn btn-ghost'>
              Login
            </NavLink>
            <NavLink to='/register' className='btn btn-primary'>
              Register
            </NavLink>
          </>
        )}
      </nav>
      <main className='py-6'>
        <Outlet />
      </main>
    </div>
  );
};

export default RootLayout;
