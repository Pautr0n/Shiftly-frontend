import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../hooks/useSession';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';

export function LoginPage(): React.ReactElement {
  const navigate = useNavigate();
  const { login, isLoading, error, isAuthenticated, clearError } = useSession();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    setValidationError('');
    clearError();
  }, [username, password, clearError]);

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
    <div className="min-h-screen w-screen flex flex-col items-center justify-center bg-[#F8F9FA] p-4">
      {/* Login Card */}
      <div className="w-full max-w-md bg-white rounded-xl shadow-xl p-8">
        {/* Logo and Title */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <img 
            src="/logo.png" 
            alt="Shifterizator Logo" 
            className="h-16 w-16 object-contain flex-shrink-0"
            onError={(e) => {
              // Fallback if logo doesn't exist
              const parent = e.currentTarget.parentElement;
              if (parent && !parent.querySelector('.logo-placeholder')) {
                const placeholder = document.createElement('div');
                placeholder.className = 'logo-placeholder h-16 w-16 bg-accent rounded-lg flex items-center justify-center flex-shrink-0';
                placeholder.textContent = 'S';
                placeholder.style.color = 'white';
                placeholder.style.fontSize = '32px';
                placeholder.style.fontWeight = 'bold';
                parent.insertBefore(placeholder, e.currentTarget);
                e.currentTarget.style.display = 'none';
              }
            }}
          />
          <h1 className="text-3xl font-bold text-gray-800">
            Shifterizator
          </h1>
        </div>

        {/* Error Messages */}
        {(error || validationError) && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
            {error || validationError}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Username Input */}
          <div>
            <Input
              id="username"
              type="text"
              label="Username"
              value={username}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUsername(e.target.value)}
              disabled={isLoading}
              autoFocus
              error={validationError && !username.trim() ? validationError : undefined}
            />
          </div>

          {/* Password Input */}
          <div>
            <Input
              id="password"
              type="password"
              label="Password"
              value={password}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
              disabled={isLoading}
              error={validationError && username.trim() && !password.trim() ? validationError : undefined}
            />
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 text-accent border-gray-300 rounded focus:ring-accent"
                disabled={isLoading}
              />
              <span className="text-sm text-gray-700">Remember me</span>
            </label>

            <a
              href="#"
              className="text-sm text-primary hover:text-primary/80 hover:underline"
              onClick={(e) => {
                e.preventDefault();
                // TODO: Implement forgot password
              }}
            >
              Forgot password?
            </a>
          </div>

          {/* Login Button */}
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#28A745] hover:bg-[#28A745]/90 text-white font-semibold py-3 rounded-full shadow-md hover:shadow-lg"
          >
            {isLoading ? 'Signing in...' : 'Login'}
          </Button>
        </form>
      </div>

      {/* Footer */}
      <footer className="mt-8 text-sm text-gray-500">
        Copyright © 2024 Shifterizator
      </footer>
    </div>
  );
}
