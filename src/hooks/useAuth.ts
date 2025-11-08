import { useAuthContext } from '../auth.tsx';

export function useAuth() {
  const ctx = useAuthContext();
  return ctx;
}
