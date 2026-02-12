import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../hooks/useSession';

export function LoginPage(): React.ReactElement {
  const navigate = useNavigate();
  const { login, isLoading, error, isAuthenticated, clearError } = useSession();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    setValidationError('');
  }, [username, password]);

  const validateForm = (): boolean => {
    if (!username.trim()) {
      setValidationError('Username is required');
      return false;
    }
    if (!password.trim()) {
      setValidationError('Password is required');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    clearError();
    setValidationError('');

    if (!validateForm()) {
      return;
    }

    try {
      await login(username.trim(), password);
    } catch (err) {
      // Error displayed via error state
    }
  };

  return (
    <div>
      <h1>Login</h1>

      {error && <p>{error}</p>}
      {validationError && <p>{validationError}</p>}

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor='username'>Username</label>
          <input
            id='username'
            type='text'
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={isLoading}
            autoFocus
          />
        </div>

        <div>
          <label htmlFor='password'>Password</label>
          <input
            id='password'
            type='password'
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
          />
        </div>

        <button type='submit' disabled={isLoading}>
          {isLoading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
    </div>
  );
}
