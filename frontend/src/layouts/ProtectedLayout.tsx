import { Navigate, Outlet } from 'react-router';
import { authClient } from '@/data';

const ProtectedLayout = () => {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <div className='flex justify-center my-10'>
        <span className='loading loading-spinner loading-lg'></span>
      </div>
    );
  }

  if (!session) return <Navigate to='/login' replace />;

  return <Outlet />;
};

export default ProtectedLayout;
