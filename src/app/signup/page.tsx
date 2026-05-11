'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth, useFirebase, setDocumentNonBlocking, useUser } from '@/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { countries } from '@/lib/countries';
import { CardParticlesBackground } from '@/components/card-particles-background';
import { useTranslation } from '@/context/translation-context';

const formSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters.'),
  email: z.string().email('Please enter a valid email.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  countryCode: z.string().min(1, 'Please select your country.'),
});

type SignUpFormValues = z.infer<typeof formSchema>;

const spanishSpeakingCountries = ['AR', 'ES', 'MX', 'CO', 'CL', 'UY', 'PE', 'VE', 'EC', 'PY', 'BO'];

export default function SignUpPage() {
  const router = useRouter();
  const auth = useAuth();
  const { firestore } = useFirebase();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, control, formState: { errors } } = useForm<SignUpFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        countryCode: '',
    }
  });

  const onSubmit = async (data: SignUpFormValues) => {
    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
      const newUser = userCredential.user;

      if (newUser) {
        const initialLanguage = spanishSpeakingCountries.includes(data.countryCode.toUpperCase()) ? 'es' : 'en';

        const userProfileRef = doc(firestore, `user_profiles/${newUser.uid}`);
        setDocumentNonBlocking(userProfileRef, {
          id: newUser.uid,
          username: data.username,
          email: newUser.email,
          countryCode: data.countryCode,
          language: initialLanguage,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          disabled: false,
        }, { merge: true });

        toast({
          title: t('auth.account_created'),
          description: t('auth.welcome_arena'),
        });
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('common.error'),
        description: error.message || 'Error.',
      });
      setIsLoading(false);
    }
  };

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

      <div className="relative z-10 flex flex-col items-center justify-center text-center mb-8">
        <h1 className="flex flex-col items-center gap-1 font-sans relative">
          <span className="text-2xl md:text-4xl font-black text-white uppercase tracking-tight relative">
            Womens Card Clash
            <motion.span 
                animate={{ opacity: [0, 1, 0], scale: [0.5, 1.6, 0.5], rotate: [0, 90, 0] }}
                transition={{ duration: 2.8, repeat: Infinity }}
                className="absolute -top-10 -right-10 text-3xl text-yellow-100 pointer-events-none drop-shadow-[0_0_15px_rgba(255,255,255,0.8)]"
            >✨</motion.span>
            <motion.span 
                animate={{ opacity: [0, 0.8, 0], scale: [0.3, 1.2, 0.3] }}
                transition={{ duration: 3.2, repeat: Infinity, delay: 1 }}
                className="absolute -bottom-4 -left-12 text-xl text-white pointer-events-none"
            >✦</motion.span>
          </span>
          <div className="flex items-center gap-2">
             <span className="text-2xl md:text-4xl font-black text-white uppercase tracking-tight">Champions</span>
             <span className="text-3xl md:text-5xl font-black text-cyan-400 drop-shadow-[0_0_20px_rgba(34,211,238,0.7)]">2026</span>
          </div>
        </h1>
      </div>

      <Card className="relative z-10 w-full max-w-[300px] border-white/10 bg-black/5 backdrop-blur-sm shadow-2xl rounded-xl">
        <CardHeader className="py-5">
          <CardTitle className="text-xl font-sans font-bold text-center text-white">{t('auth.signup_title')}</CardTitle>
          <CardDescription className="text-center text-[10px] text-white/60">{t('auth.signup_desc')}</CardDescription>
        </CardHeader>
        <CardContent className="pb-6">
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="username" className="text-white/70 text-[10px] uppercase">{t('auth.username')}</Label>
              <Input id="username" placeholder="Battle name" className="h-9 bg-white/5 border-white/10" {...register('username')} />
              {errors.username && <p className="text-[10px] text-destructive">{errors.username.message}</p>}
            </div>
            
            <div className="grid gap-1.5">
              <Label htmlFor="countryCode" className="text-white/70 text-[10px] uppercase">{t('auth.country')}</Label>
              <Controller
                name="countryCode"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger id="countryCode" className="h-9 bg-white/5 border-white/10">
                      <SelectValue placeholder="..." />
                    </SelectTrigger>
                    <SelectContent>
                      {countries.map((country) => (
                        <SelectItem key={country.code} value={country.code}>
                          <span className="flex items-center gap-2">
                            <span>{country.flag}</span>
                            <span>{country.name}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.countryCode && <p className="text-[10px] text-destructive">{errors.countryCode.message}</p>}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="email" className="text-white/70 text-[10px] uppercase">{t('auth.email')}</Label>
              <Input id="email" type="email" placeholder="m@example.com" className="h-9 bg-white/5 border-white/10" {...register('email')} />
              {errors.email && <p className="text-[10px] text-destructive">{errors.email.message}</p>}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="password" className="text-white/70 text-[10px] uppercase">{t('auth.password')}</Label>
              <Input id="password" type="password" className="h-9 bg-white/5 border-white/10" {...register('password')} />
              {errors.password && <p className="text-[10px] text-destructive">{errors.password.message}</p>}
            </div>
            <Button type="submit" disabled={isLoading} className="w-full font-black uppercase tracking-widest text-xs h-10 mt-2 bg-primary text-primary-foreground hover:bg-primary/90">
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('common.signup')}
            </Button>
          </form>
        </CardContent>
      </Card>
      
      <div className="relative z-10 mt-6 text-center text-xs">
        <p className="text-white/60">
          {t('auth.have_account')}{" "}
          <Link href="/login" className="underline underline-offset-4 hover:text-cyan-400 font-bold text-white transition-colors">
            {t('auth.login_here')}
          </Link>
        </p>
      </div>
    </main>
  );
}