import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { authClient } from '@/data';

type AuthFormProps = { mode: 'login' | 'register' };

const AuthForm = ({ mode }: AuthFormProps) => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isRegister = mode === 'register';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if ((isRegister && !form.name.trim()) || !form.email || !form.password) {
      setError('All fields are required');
      return;
    }
    if (isRegister && form.password.length < 8) {
      setError('The password needs at least 8 characters');
      return;
    }
    setLoading(true);
    const { error } = isRegister
      ? await authClient.signUp.email({ name: form.name.trim(), email: form.email, password: form.password })
      : await authClient.signIn.email({ email: form.email, password: form.password });
    setLoading(false);
    if (error) {
      setError(error.message ?? 'Something went wrong');
      return;
    }
    navigate('/');
  };

  return (
    <form className='mx-auto flex max-w-sm flex-col gap-3' onSubmit={handleSubmit}>
      <h1 className='text-2xl font-bold'>{isRegister ? 'Create an account' : 'Sign in'}</h1>
      {isRegister && (
        <label className='floating-label'>
          <span>Name</span>
          <input name='name' value={form.name} onChange={handleChange} className='input w-full' placeholder='Name' />
        </label>
      )}
      <label className='floating-label'>
        <span>Email</span>
        <input
          name='email'
          type='email'
          value={form.email}
          onChange={handleChange}
          className='input w-full'
          placeholder='Email'
        />
      </label>
      <label className='floating-label'>
        <span>Password</span>
        <input
          name='password'
          type='password'
          value={form.password}
          onChange={handleChange}
          className='input w-full'
          placeholder='Password'
        />
      </label>
      {error && <p className='text-error'>{error}</p>}
      <button className='btn btn-primary' disabled={loading}>
        {isRegister ? 'Register' : 'Login'}
      </button>
      <small>
        {isRegister ? 'Already have an account? ' : "Don't have an account? "}
        <Link to={isRegister ? '/login' : '/register'} className='link link-primary'>
          {isRegister ? 'Login' : 'Register'}
        </Link>
      </small>
    </form>
  );
};

export default AuthForm;
