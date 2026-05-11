'use client';

import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFirebase, useUser, useDoc, useCollection, useMemoFirebase, updateDocumentNonBlocking, useScreenSimulator, type ScreenMode } from '@/firebase';
import { doc, collection, query } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { MainLayout } from '@/components/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2, ArrowLeft, Home, Globe, Volume2, VolumeX, LogOut, Sliders } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { UserProfile, Team, UserLanguage } from '@/lib/types';
import { languageNames } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { countries, getFlag } from '@/lib/countries';
import { ImpactButton } from '@/components/impact-button';
import { useTranslation } from '@/context/translation-context';
import { motion } from 'framer-motion';
import { useSound } from '@/context/sound-context';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';

const profileFormSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters long.'),
  countryCode: z.string().min(1, 'Please select your country.'),
  language: z.enum(['es', 'en', 'pt']),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export default function ProfilePage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const { firestore, auth } = useFirebase();
  const { isSoundEnabled, toggleSound, volume, setVolume } = useSound();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [isUpdating, setIsUpdating] = useState(false);
  const { screenMode, setScreenMode } = useScreenSimulator();

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'user_profiles', user.uid);
  }, [firestore, user]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const userTeamsQuery = useMemoFirebase(() => {
      if (!firestore || !user) return null;
      return query(collection(firestore, 'user_profiles', user.uid, 'teams'));
  }, [firestore, user]);
  const { data: teams, isLoading: areTeamsLoading } = useCollection<Team>(userTeamsQuery);

  const { register, handleSubmit, control, formState, reset } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      username: '',
      countryCode: '',
      language: 'es',
    },
  });

  useEffect(() => {
    if (userProfile?.username) {
      reset({ 
        username: userProfile.username,
        countryCode: userProfile.countryCode || '',
        language: userProfile.language || 'es',
      });
    }
  }, [userProfile, reset]);

  const onSubmit = async (data: ProfileFormValues) => {
    if (!user || !userProfileRef) return;
    setIsUpdating(true);
    try {
      updateDocumentNonBlocking(userProfileRef, { 
        username: data.username,
        countryCode: data.countryCode,
        language: data.language,
        updatedAt: new Date().toISOString(),
      });

      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: data.username });
      }

      toast({
        title: 'Profile Updated',
        description: 'Your profile has been successfully updated.',
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Update Failed',
        description: error.message || 'Could not update your profile.',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSignOut = async () => {
    if (auth) {
      await auth.signOut();
    }
    router.replace('/login');
  };
  
  if (isUserLoading || !user) {
    return <MainLayout><div></div></MainLayout>
  }

  return (
    <MainLayout>
      <div className="space-y-8">
        <header className="relative">
          <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2], filter: ["blur(20px)", "blur(35px)", "blur(20px)"] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} className="absolute inset-0 bg-yellow-400/30 -z-10 rounded-full w-full max-lg" />
          <h1 className="text-4xl md:text-6xl main-title-3d">Mi Perfil</h1>
          <p className="text-muted-foreground mt-2">Manage your account and team details.</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-6">
            <Card className="glass-bezel">
              <CardHeader className="items-center">
                <Avatar className="h-24 w-24 mb-4"><AvatarImage src={user.photoURL ?? ''} /><AvatarFallback className="text-3xl">{userProfile?.username?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase()}</AvatarFallback></Avatar>
                <CardTitle className="flex items-center gap-2">{getFlag(userProfile?.countryCode)} {userProfile?.username}</CardTitle>
                <CardDescription>{user.email}</CardDescription>
                <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground bg-white/5 px-2 py-1 rounded-full"><Globe className="h-3 w-3" /><span>{languageNames[userProfile?.language || 'es'].name} {languageNames[userProfile?.language || 'es'].flag}</span></div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3"><Button variant="outline" className="w-full glass-bezel-interactive" onClick={handleSignOut}><LogOut className="mr-2 h-4 w-4 text-destructive" />{t('nav.logout')}</Button></CardContent>
            </Card>

            <Card className="glass-bezel">
                <CardHeader><CardTitle className="flex items-center gap-2"><Sliders className="h-5 w-5 text-accent" />Configuración de Audio</CardTitle></CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10">
                        <div className="space-y-0.5"><Label className="text-sm font-bold uppercase text-white/80">Sonido Global</Label><p className="text-[10px] text-white/40 uppercase font-black">Activar música y efectos</p></div>
                        <div className="flex items-center gap-3">{isSoundEnabled ? <Volume2 className="h-4 w-4 text-accent" /> : <VolumeX className="h-4 w-4 text-muted-foreground" />}<Switch checked={isSoundEnabled} onCheckedChange={toggleSound} /></div>
                    </div>
                    <div className="space-y-4 p-4 bg-white/5 rounded-lg border border-white/10">
                        <div className="flex justify-between items-center"><Label className="text-[10px] font-black uppercase text-accent">Volumen de la Arena</Label><span className="font-mono text-xs font-bold text-white">{volume}%</span></div>
                        <Slider value={[volume]} max={100} step={1} onValueChange={(vals) => setVolume(vals[0])} disabled={!isSoundEnabled} />
                    </div>
                </CardContent>
            </Card>

            <Card className="glass-bezel">
                <CardHeader><CardTitle>Update Profile</CardTitle></CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <div className="space-y-2"><Label htmlFor="username">Username</Label><Input id="username" {...register('username')} />{formState.errors.username && <p className="text-sm text-destructive">{formState.errors.username.message}</p>}</div>
                        <div className="space-y-2"><Label htmlFor="countryCode">País</Label><Controller name="countryCode" control={control} render={({ field }) => (<Select onValueChange={field.onChange} value={field.value}><SelectTrigger id="countryCode"><SelectValue placeholder="Selecciona tu país" /></SelectTrigger><SelectContent>{countries.map((country) => (<SelectItem key={country.code} value={country.code}><span className="flex items-center gap-2"><span>{country.flag}</span><span>{country.name}</span></span></SelectItem>))}</SelectContent></Select>)}/>{formState.errors.countryCode && <p className="text-sm text-destructive">{formState.errors.countryCode.message}</p>}</div>
                        <div className="space-y-2"><Label htmlFor="language">Idioma / Language</Label><Controller name="language" control={control} render={({ field }) => (<Select onValueChange={field.onChange} value={field.value}><SelectTrigger id="language"><SelectValue placeholder="Selecciona idioma" /></SelectTrigger><SelectContent>{(Object.keys(languageNames) as UserLanguage[]).map((lang) => (<SelectItem key={lang} value={lang}><span className="flex items-center gap-2"><span>{languageNames[lang].flag}</span><span>{languageNames[lang].name}</span></span></SelectItem>))}</SelectContent></Select>)}/></div>
                        <Button type="submit" disabled={isUpdating} className="w-full">{isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save Changes</Button>
                    </form>
                </CardContent>
            </Card>
          </div>
          
          <div className="lg:col-span-2 space-y-8">
            <Card className="glass-bezel">
              <CardHeader><CardTitle>My Teams</CardTitle><CardDescription>A list of all the teams you own.</CardDescription></CardHeader>
              <CardContent>{areTeamsLoading ? (<div className="space-y-2"><div className="h-12 w-full bg-muted rounded-md animate-pulse"></div><div className="h-12 w-full bg-muted rounded-md animate-pulse"></div></div>) : teams && teams.length > 0 ? (<ul className="space-y-2">{teams.map(team => (<li key={team.id} className="p-4 border rounded-md flex justify-between items-center bg-card/30"><span className="font-medium">{team.name}</span><span className="text-muted-foreground text-sm">Funds: ${team.virtualCurrency}</span></li>))}</ul>) : (<p className="text-muted-foreground text-center">You don't own any teams yet.</p>)}</CardContent>
            </Card>
            <Card className="glass-bezel">
                <CardHeader><CardTitle>Configuración de Pantalla</CardTitle><CardDescription>Simula cómo se ve la aplicación en diferentes tamaños de pantalla.</CardDescription></CardHeader>
                <CardContent><div className="space-y-2"><Label htmlFor="screen-mode">Modo de Visualización</Label><Select value={screenMode} onValueChange={(value) => setScreenMode(value as ScreenMode)}><SelectTrigger id="screen-mode"><SelectValue placeholder="Seleccionar modo" /></SelectTrigger><SelectContent><SelectItem value="default">Por Defecto (actual)</SelectItem><SelectItem value="mobile">Celular (360x800, 9:19.5)</SelectItem><SelectItem value="tablet-portrait">Tablet - Vertical (768x1024)</SelectItem><SelectItem value="tablet-landscape">Tablet - Horizontal (1024x768)</SelectItem><SelectItem value="desktop">Escritorio (1920x1080)</SelectItem></SelectContent></Select></div></CardContent>
            </Card>
          </div>
        </div>
        
        <div className="mt-12 flex flex-col md:flex-row justify-between items-center gap-6 border-t border-white/5 pt-8">
            <ImpactButton onClick={() => router.back()} icon={ArrowLeft}>
                {t('common.back_prev')}
            </ImpactButton>
            <ImpactButton href="/dashboard" icon={Home}>
                {t('common.main_menu')}
            </ImpactButton>
        </div>
      </div>
    </MainLayout>
  );
}
