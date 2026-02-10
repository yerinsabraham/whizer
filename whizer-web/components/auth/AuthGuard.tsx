"use client";

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';

/**
 * AuthGuard — redirects unauthenticated users to /login
 * and authenticated users away from auth pages.
 */
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading, initialized } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!initialized || loading) return;

    const isAuthPage = pathname.startsWith('/login') || pathname.startsWith('/signup');
    const isProtectedPage = pathname.startsWith('/home') || 
                            pathname.startsWith('/transactions') || 
                            pathname.startsWith('/kyc') || 
                            pathname.startsWith('/settings');

    if (!user && isProtectedPage) {
      router.replace('/login');
    }

    if (user && isAuthPage) {
      router.replace('/home');
    }
  }, [user, loading, initialized, pathname, router]);

  // Show loading spinner while auth is initializing
  if (!initialized || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-[#56E5A4] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#9a9a9a] text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
