'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BookUser, Swords, Users, Home, LogOut, Loader2 } from 'lucide-react';
import { Logo } from '@/components/icons';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { useFirebase, useUser, useDoc, useMemoFirebase } from '@/firebase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useEffect } from 'react';
import type { UserProfile } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/context/translation-context';
import { motion } from 'framer-motion';

const FALLBACK_LOADING_URL = "https://storage.googleapis.com/firebasestudio-91834.appspot.com/studio-9183488477/1740262198083-v.jpg";

function GlobalLoader() {
  const { t } = useTranslation();
  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-background z-[1000] overflow-hidden">
      <div className="relative flex items-center justify-center">
        <motion.div
            animate={{ scale: [1, 1.4, 1], opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 2.5, repeat: Infinity }}
            className="absolute inset-0 bg-yellow-400/40 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          className="relative w-32 h-32 md:w-48 md:h-48 rounded-full border-4 border-accent flex items-center justify-center overflow-hidden shadow-[0_0_50px_rgba(234,179,8,0.5)] bg-black"
        >
          <img src={FALLBACK_LOADING_URL} alt="Loading..." className="w-full h-full object-cover" />
        </motion.div>
      </div>
      <p className="mt-10 text-accent font-black uppercase tracking-[0.4em] text-sm animate-pulse">
        {t('common.loading_adrena')}
      </p>
    </div>
  );
}

export function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { auth, firestore } = useFirebase();
  const { user, isUserLoading } = useUser();
  const { t } = useTranslation();

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'user_profiles', user.uid);
  }, [firestore, user]);
  
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  useEffect(() => {
    if (!isUserLoading && (!user || user.isAnonymous)) {
      router.replace('/login');
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user || user.isAnonymous) {
    return <GlobalLoader />;
  }
  
  const handleSignOut = async () => {
    await auth.signOut();
    router.replace('/login');
  };

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="p-4">
          <Link href="/dashboard" className="flex items-center gap-2 group">
            <Logo className="w-6 h-6 text-primary" />
            <span className="font-headline text-lg font-bold tracking-tight leading-none">
              Card Clash <br/> <span className="text-cyan-400 text-xs">Champions 2026</span>
            </span>
          </Link>
        </SidebarHeader>
        <SidebarContent className="px-2">
          <SidebarMenu>
            {[
              { href: '/dashboard', label: t('nav.lobby'), icon: Home },
              { href: '/teams', label: t('nav.teams'), icon: Users },
              { href: '/recruit', label: t('nav.recruit'), icon: BookUser },
            ].map((item) => (
              <SidebarMenuItem key={item.href} className="my-1">
                <SidebarMenuButton asChild isActive={pathname.startsWith(item.href)}>
                  <Link href={item.href} className="flex items-center gap-3">
                    <item.icon className="w-5 h-5" />
                    <span className="text-sm uppercase tracking-wider">{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="p-4 border-t border-white/5">
            <Button variant="outline" size="sm" className="w-full" onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                {t('nav.logout')}
            </Button>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <div className="min-h-screen p-4 md:p-8 bg-background">
          <div className="space-y-6">
              {children}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
