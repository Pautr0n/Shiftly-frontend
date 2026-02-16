import { useSession } from './useSession';

export function useCanEdit(): boolean {
  const { session } = useSession();
  const role = session?.role;
  if (!role) return false;
  return role !== 'EMPLOYEE' && role !== 'READONLYMANAGER';
}
