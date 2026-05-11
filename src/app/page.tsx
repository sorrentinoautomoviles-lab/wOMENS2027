
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { CardParticlesBackground } from '@/components/card-particles-background';
import { motion } from 'framer-motion';
import { useTranslation } from '@/context/translation-context';

export default function HomePage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { t } = useTranslation();

  useEffect(() => {
    if (!isUserLoading && user && !user.isAnonymous) {
      router.replace('/dashboard');
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || (user && !user.isAnonymous)) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-4">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </main>
    );
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center p-4 bg-background overflow-hidden">
      <CardParticlesBackground />

      <div className="relative z-10 flex flex-col items-center justify-center text-center mb-12">
        <h1 className="flex flex-col items-center gap-1 font-sans relative">
          <span className="text-4xl md:text-6xl font-black text-white uppercase tracking-tight relative">
            Womens Card Clash
            <motion.span 
                animate={{ opacity: [0, 1, 0], scale: [0.5, 1.3, 0.5], rotate: [0, 90, 0] }}
                transition={{ duration: 2.5, repeat: Infinity }}
                className="absolute -top-6 -right-10 text-2xl text-yellow-100 pointer-events-none"
            >✨</motion.span>
            <motion.span 
                animate={{ opacity: [0, 1, 0], scale: [0.4, 1.2, 0.4], rotate: [0, -45, 0] }}
                transition={{ duration: 3, repeat: Infinity, delay: 0.8 }}
                className="absolute top-0 -left-12 text-lg text-white pointer-events-none"
            >✦</motion.span>
            <motion.span 
                animate={{ opacity: [0, 0.8, 0], scale: [0.3, 1, 0.3] }}
                transition={{ duration: 2, repeat: Infinity, delay: 1.5 }}
                className="absolute -bottom-4 right-4 text-sm text-yellow-200 pointer-events-none"
            >✨</motion.span>
             <motion.span 
                animate={{ opacity: [0, 0.9, 0], scale: [0.5, 1.1, 0.5] }}
                transition={{ duration: 4, repeat: Infinity, delay: 0.2 }}
                className="absolute top-2 right-20 text-xs text-white pointer-events-none"
            >✦</motion.span>
            <motion.span 
                animate={{ opacity: [0, 1, 0], scale: [0.7, 1.2, 0.7] }}
                transition={{ duration: 3.2, repeat: Infinity, delay: 1.8 }}
                className="absolute top-10 -right-20 text-xl text-yellow-50 pointer-events-none"
            >✨</motion.span>
          </span>
          <div className="flex items-center gap-4">
             <span className="text-4xl md:text-6xl font-black text-white uppercase tracking-tight">Champions</span>
             <span className="text-5xl md:text-8xl font-black text-cyan-400 drop-shadow-[0_0_20px_rgba(34,211,238,0.6)]">2026</span>
          </div>
        </h1>

        <p className="mt-6 text-sm md:text-lg text-white/50 font-bold uppercase tracking-[0.4em] bg-black/40 px-8 py-2 rounded-full border border-white/10 backdrop-blur-md">
          The Ultimate TCG Game
        </p>
      </div>
      <div className="relative z-10 flex flex-col sm:flex-row gap-4 w-full max-w-xs sm:max-w-none justify-center">
        <Link href="/login" className="flex-1 sm:flex-initial">
          <Button size="lg" className="w-full sm:w-56 h-14 text-lg glass-bezel-interactive font-bold bg-white text-black hover:bg-white/90">
            {t('common.login')}
          </Button>
        </Link>
        <Link href="/signup" className="flex-1 sm:flex-initial">
          <Button size="lg" variant="outline" className="w-full sm:w-56 h-14 text-lg glass-bezel-interactive font-bold border-white/20 text-white hover:bg-white/5">
            {t('common.signup')}
          </Button>
        </Link>
      </div>
    </main>
  );
}
