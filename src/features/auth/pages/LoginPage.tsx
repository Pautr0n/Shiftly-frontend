import React, { useState, useEffect, useRef } from 'react';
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
  const isClearingPasswordRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    // Don't clear errors if we're programmatically clearing the password after login failure
    if (isClearingPasswordRef.current) {
      isClearingPasswordRef.current = false;
      return;
    }
    // Only clear validation errors when user types, not API errors
    // API errors should persist until user attempts login again or manually clears
    setValidationError('');
    // Don't clear API errors immediately - let them persist so user can read them
    // They will be cleared when user submits the form again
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
      await login(username.trim(), password, rememberMe);
    } catch (err) {
      // Clear password field on login failure (security best practice)
      // Use ref to prevent useEffect from clearing the error message
      isClearingPasswordRef.current = true;
      setPassword('');
      // Error displayed via error state
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#F8F9FA] to-gray-100 p-4">
      {/* Login Card - Split into Header and Body */}
      <div className="w-full max-w-md bg-white rounded-lg shadow-[0_2px_8px_rgba(0,0,0,0.1)] overflow-hidden">
        {/* HEADER SECTION */}
        <div className="bg-[#1A2B42] p-6 rounded-t-[12px] flex justify-center items-center">
          <img 
            src="/logo.png" 
            alt="Shifterizator Logo" 
            className="max-w-[70%] h-auto object-contain m-0"
            onError={(e) => {
              const parent = e.currentTarget.parentElement;
              if (parent && !parent.querySelector('.logo-placeholder')) {
                const placeholder = document.createElement('div');
                placeholder.className = 'logo-placeholder max-w-[70%] h-auto bg-[#28A745] rounded-lg flex items-center justify-center';
                placeholder.style.minHeight = '60px';
                placeholder.textContent = 'S';
                placeholder.style.color = 'white';
                placeholder.style.fontSize = '32px';
                placeholder.style.fontWeight = 'bold';
                parent.insertBefore(placeholder, e.currentTarget);
                e.currentTarget.style.display = 'none';
              }
            }}
          />
        </div>

        {/* BODY SECTION */}
        <div className="px-6 py-8 flex flex-col gap-4">
          {/* Error Messages */}
          {(error || validationError) && (
            <div className="mb-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error || validationError}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Username Input */}
            <div className="flex flex-col gap-2">
              <label htmlFor="username" className="text-[13px] font-medium text-[#6B7280]">
                Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUsername(e.target.value)}
                disabled={isLoading}
                autoFocus
                className="w-full px-3 py-3 rounded-[6px] border border-[#D1D5DB] bg-white text-base ring-offset-background placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                placeholder="Enter your username"
              />
              {validationError && !username.trim() && (
                <p className="text-sm text-red-600" role="alert">
                  {validationError}
                </p>
              )}
            </div>

            {/* Password Input */}
            <div className="flex flex-col gap-2">
              <label htmlFor="password" className="text-[13px] font-medium text-[#6B7280]">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                disabled={isLoading}
                className="w-full px-3 py-3 rounded-[6px] border border-[#D1D5DB] bg-white text-base ring-offset-background placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                placeholder="Enter your password"
              />
              {validationError && username.trim() && !password.trim() && (
                <p className="text-sm text-red-600" role="alert">
                  {validationError}
                </p>
              )}
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-[#28A745] border-gray-300 rounded focus:ring-[#28A745]"
                  disabled={isLoading}
                />
                <span className="text-sm text-gray-700">Remember me</span>
              </label>

              <a
                href="#"
                className="text-sm text-[#0D6EFD] hover:text-[#0D6EFD]/80 hover:underline"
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
              className="w-full bg-[#28A745] hover:bg-[#28A745]/90 text-white mt-2"
            >
              {isLoading ? 'Signing in...' : 'Login'}
            </Button>
          </form>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-6 text-sm text-[#9CA3AF] text-center">
        Copyright © 2024 Shifterizator
      </footer>
    </div>
  );
}
