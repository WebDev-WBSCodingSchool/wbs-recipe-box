import { authClient } from '@/data';

const Account = () => {
  const { data: session } = authClient.useSession();

  return (
    <section className='space-y-2'>
      <h1 className='text-3xl font-bold'>Your account</h1>
      <p>Signed in as {session?.user.email}.</p>
    </section>
  );
};

export default Account;
