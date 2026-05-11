'use client';

import { useUser } from '@/firebase';

const ADMIN_EMAIL = 'admin@superleague.com';

/**
 * Custom hook to determine if the currently logged-in user is an administrator.
 * @returns An object containing `isAdmin` (boolean) and `isCheckingAdmin` (boolean).
 */
export function useAdmin() {
  const { user, isUserLoading } = useUser();

  const isAdmin = !isUserLoading && !!user && user.email === ADMIN_EMAIL;

  return { isAdmin, isCheckingAdmin: isUserLoading };
}
