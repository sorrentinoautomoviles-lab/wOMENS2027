'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser, useAuth } from '@/firebase';
import { Loader2, LogOut, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { LoginForm } from '@/components/login-form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CardParticlesBackground } from '@/components/card-particles-background';
import { useTranslation } from '@/context/translation-context';

function LoginContent() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useTranslation();
  const [showStuckHelp, setShowStuckHelp] = useState(false);

  const errorType = searchParams.get('error');

  useEffect(() => {
    if (!isUserLoading && user && !user.isAnonymous) {
      router.replace('/dashboard');
    }

    const timer = setTimeout(() => {
        if (user && !user.isAnonymous) {
            setShowStuckHelp(true);
        }
    }, 5000);

    return () => clearTimeout(timer);
  }, [user, isUserLoading, router]);

  const handleForceLogout = async () => {
    await auth.signOut();
    setShowStuckHelp(false);
    window.location.reload();
  };

  if (isUserLoading || (user && !user.isAnonymous)) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-4">
        <Loader2 className="h-16 w-16 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground animate-pulse">{t('common.loading')}</p>
        
        {showStuckHelp && (
            <div className="mt-8 text-center space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <p className="text-xs text-muted-foreground">¿Parece que tarda demasiado?</p>
                <Button variant="outline" size="sm" onClick={handleForceLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Cerrar sesión y reintentar
                </Button>
            </div>
        )}
      </main>
    );
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center p-4 bg-background overflow-hidden">
      <CardParticlesBackground />

      <div className="relative z-10 flex flex-col items-center justify-center text-center mb-10">
        <h1 className="flex flex-col items-center gap-1 font-sans relative">
          <span className="text-3xl md:text-5xl font-black text-white uppercase tracking-tight relative">
            Womens Card Clash
            <motion.span 
                animate={{ opacity: [0, 1, 0], scale: [0.5, 1.5, 0.5], rotate: [0, 90, 0] }}
                transition={{ duration: 2.5, repeat: Infinity, delay: 0.1 }}
                className="absolute -top-8 -right-12 text-3xl text-yellow-100 pointer-events-none drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]"
            >✨</motion.span>
            <motion.span 
                animate={{ opacity: [0, 0.9, 0], scale: [0.4, 1.3, 0.4], rotate: [0, -45, 0] }}
                transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}
                className="absolute bottom-2 -left-14 text-xl text-white pointer-events-none drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]"
            >✦</motion.span>
          </span>
          <div className="flex items-center gap-3">
             <span className="text-3xl md:text-5xl font-black text-white uppercase tracking-tight">Champions</span>
             <span className="text-4xl md:text-7xl font-black text-cyan-400 drop-shadow-[0_0_20px_rgba(34,211,238,0.7)]">2026</span>
          </div>
        </h1>

        <p className="mt-4 text-[10px] md:text-xs font-bold text-muted-foreground uppercase tracking-[0.4em] opacity-80 bg-black/40 px-6 py-1.5 rounded-full border border-white/10 backdrop-blur-md">
          The Ultimate TCG Game
        </p>
      </div>

      <div className="relative z-10 w-full max-w-[280px] space-y-4">
        {errorType === 'blocked' && (
            <Alert variant="destructive" className="bg-destructive/20 border-destructive/50 backdrop-blur-sm">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>{t('auth.blocked_access')}</AlertTitle>
                <AlertDescription>
                    {t('auth.blocked_desc')}
                </AlertDescription>
            </Alert>
        )}

        <Card className="relative z-10 w-full border-white/10 bg-black/5 backdrop-blur-sm shadow-2xl overflow-hidden rounded-xl">
            <CardHeader className="py-6">
              <CardTitle className="text-xl font-sans font-bold text-center text-white">{t('auth.login_title')}</CardTitle>
              <CardDescription className="text-center text-[10px] text-white/60">{t('auth.login_desc')}</CardDescription>
            </CardHeader>
            <CardContent className="pb-8">
              <LoginForm />
            </CardContent>
        </Card>
      </div>

      <div className="relative z-10 mt-8 text-center text-xs space-y-3">
        <p className="text-white/60">
          {t('auth.no_account')}{" "}
          <Link href="/signup" className="font-bold text-white hover:text-cyan-400 transition-colors">
            {t('auth.signup_here')}
          </Link>
        </p>
        <p>
          <Link href="/forgot-password" className="text-white/40 hover:text-white transition-colors text-[10px]">
            {t('auth.forgot_password')}
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
    return (
        <Suspense fallback={<main className="flex min-h-screen items-center justify-center"><Loader2 className="animate-spin" /></main>}>
            <LoginContent />
        </Suspense>
    );
}