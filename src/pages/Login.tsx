import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

export const Login: React.FC = () => {
  const { login, isTeacher, isStudent, accessToken, email: loggedEmail } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [needsNewPassword, setNeedsNewPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(
        email,
        password,
        needsNewPassword ? newPassword : undefined
      );
    } catch (err: any) {
      if (err.message === 'NEW_PASSWORD_REQUIRED') {
        setNeedsNewPassword(true);
      } else {
        setError(err.message || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  // ✅ Redirect once user is logged in & role assigned
  useEffect(() => {
    // If no login yet, skip redirect
    if (!accessToken || !loggedEmail) return;

    if (isTeacher) {
      navigate('/teacher');
    } else if (isStudent) {
      navigate('/student');
    }

  }, [accessToken, loggedEmail, isTeacher, isStudent, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white shadow rounded p-6 w-full max-w-sm space-y-4"
      >
        <h1 className="text-xl font-semibold text-center">
          Assignment Tracker Login
        </h1>

        {error && <div className="text-red-600 text-sm">{error}</div>}

        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Input
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {needsNewPassword && (
          <>
            <Input
              label="New Password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <div className="text-xs text-blue-600">
              Your account requires a new password. Set a new password to continue.
            </div>
          </>
        )}

        <Button type="submit" disabled={loading} className="w-full">
          {needsNewPassword
            ? 'Set New Password'
            : loading
            ? 'Logging in...'
            : 'Login'}
        </Button>
      </form>
    </div>
  );
};
