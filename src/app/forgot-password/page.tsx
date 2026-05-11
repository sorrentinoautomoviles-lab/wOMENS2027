
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFirebase } from '@/firebase';
import { sendPasswordResetEmail } from 'firebase/auth';
import { Loader2, ArrowLeft, MailCheck, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CardParticlesBackground } from '@/components/card-particles-background';
import { useTranslation } from '@/context/translation-context';

const formSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
});

type ForgotPasswordFormValues = z.infer<typeof formSchema>;

export default function ForgotPasswordPage() {
  const { auth } = useFirebase();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors } } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(formSchema),
  });

  const onSubmit = async (data: ForgotPasswordFormValues) => {
    if (!auth) {
        setError("Auth service unavailable.");
        return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      await sendPasswordResetEmail(auth, data.email);
      setIsSent(true);
      toast({
        title: t('auth.forgot_sent_title'),
        description: t('auth.forgot_sent_desc'),
      });
    } catch (error: any) {
      let message = t('common.error');
      if (error.code === 'auth/too-many-requests') {
          message = t('auth.rate_limit_desc');
      }
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center p-4 bg-background overflow-hidden">
      <CardParticlesBackground />

      <div className="relative z-10 flex flex-col items-center justify-center text-center mb-8">
        <h1 className="flex flex-col items-center gap-1 font-sans relative">
          <span className="text-2xl md:text-4xl font-black text-white uppercase tracking-tight relative">
            Womens Card Clash
            <motion.span 
                animate={{ opacity: [0, 1, 0], scale: [0.5, 1.4, 0.5], rotate: [0, 90, 0] }}
                transition={{ duration: 2.5, repeat: Infinity }}
                className="absolute -top-8 -right-10 text-3xl text-yellow-100 pointer-events-none drop-shadow-[0_0_15px_rgba(255,255,255,0.8)]"
            >✨</motion.span>
          </span>
          <div className="flex items-center gap-2">
             <span className="text-2xl md:text-4xl font-black text-white uppercase tracking-tight">Champions</span>
             <span className="text-3xl md:text-5xl font-black text-cyan-400 drop-shadow-[0_0_20px_rgba(34,211,238,0.7)]">2026</span>
          </div>
        </h1>
      </div>

      <Card className="relative z-10 w-full max-w-[300px] border-white/10 bg-black/5 backdrop-blur-sm shadow-2xl rounded-xl">
        <CardHeader className="py-6">
          <CardTitle className="text-xl font-sans font-bold text-center text-white">{t('auth.forgot_title')}</CardTitle>
          <CardDescription className="text-center text-[10px] text-white/60">
            {isSent 
              ? t('auth.forgot_sent_title') 
              : t('auth.forgot_desc_init')}
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-8">
          {isSent ? (
             <div className="text-center space-y-6 animate-in fade-in zoom-in duration-300">
                <div className="flex justify-center">
                    <div className="bg-primary/20 p-4 rounded-full">
                        <MailCheck className="h-10 w-10 text-primary" />
                    </div>
                </div>
                <div className="space-y-2">
                    <p className="text-sm font-medium text-white">{t('auth.forgot_success_msg')}</p>
                </div>
                <Link href="/login" className="block">
                    <Button variant="outline" className="w-full font-bold border-white/20">
                        {t('auth.back_to_login')}
                    </Button>
                </Link>
             </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
              {error && (
                <Alert variant="destructive" className="bg-destructive/10 border-destructive/50">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle className="text-xs">{t('common.error')}</AlertTitle>
                    <AlertDescription className="text-[10px]">{error}</AlertDescription>
                </Alert>
              )}

              <div className="grid gap-2">
                <Label htmlFor="email" className="text-white/70 text-[10px] uppercase">{t('auth.email')}</Label>
                <Input 
                    id="email" 
                    type="email" 
                    placeholder="warrior@example.com" 
                    className="bg-white/5 border-white/10"
                    {...register('email')} 
                    disabled={isLoading}
                />
                {errors.email && <p className="text-[10px] text-destructive">{errors.email.message}</p>}
              </div>

              <Button type="submit" disabled={isLoading} className="w-full font-black uppercase tracking-widest text-xs h-10 bg-primary text-primary-foreground hover:bg-primary/90">
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t('auth.send_link')}
              </Button>

              <Link href="/login" className="flex items-center justify-center gap-2 text-[10px] text-white/40 hover:text-white transition-colors mt-2">
                <ArrowLeft className="h-3 w-3" />
                {t('auth.back_to_login')}
              </Link>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
