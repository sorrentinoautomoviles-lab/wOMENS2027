'use client';

import { MainLayout } from '@/components/main-layout';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useDoc, useFirebase, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection, query } from 'firebase/firestore';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, ArrowLeft, Home, Trophy, Users, Calendar, ShieldCheck, ExternalLink } from 'lucide-react';
import { getFlag } from '@/lib/countries';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import type { UserProfile, Team } from '@/lib/types';
import { useTranslation } from '@/context/translation-context';
import { ImpactButton } from '@/components/impact-button';
import { Badge } from '@/components/ui/badge';

export default function UserPublicProfilePage() {
    const params = useParams();
    const router = useRouter();
    const userId = params.id as string;
    const { firestore } = useFirebase();
    const { user: currentUser } = useUser();
    const { t } = useTranslation();

    const userProfileRef = useMemoFirebase(() => {
        if (!firestore || !userId) return null;
        return doc(firestore, 'user_profiles', userId);
    }, [firestore, userId]);
    const { data: userProfile, isLoading: isUserLoading } = useDoc<UserProfile>(userProfileRef);

    const userTeamsQuery = useMemoFirebase(() => {
        if (!firestore || !userId) return null;
        return query(collection(firestore, 'user_profiles', userId, 'teams'));
    }, [firestore, userId]);
    const { data: teams, isLoading: areTeamsLoading } = useCollection<Team>(userTeamsQuery);

    if (isUserLoading) {
        return (
            <MainLayout>
                <div className="flex justify-center items-center h-[60vh]">
                    <Loader2 className="h-16 w-16 animate-spin text-accent" />
                </div>
            </MainLayout>
        );
    }

    if (!userProfile) {
        return (
            <MainLayout>
                <div className="text-center py-20">
                    <h2 className="text-2xl font-bold main-title-3d">Guerrera no encontrada</h2>
                    <p className="text-muted-foreground mt-4">El perfil solicitado no existe o ha sido eliminado.</p>
                    <Button onClick={() => router.back()} className="mt-8">Volver</Button>
                </div>
            </MainLayout>
        );
    }

    const isMe = currentUser?.uid === userId;

    return (
        <MainLayout>
            <div className="max-w-6xl mx-auto space-y-8">
                <header className="relative py-12 px-8 rounded-3xl overflow-hidden glass-bezel border-white/10">
                    <motion.div 
                        animate={{ opacity: [0.1, 0.3, 0.1], scale: [1, 1.2, 1] }}
                        transition={{ duration: 5, repeat: Infinity }}
                        className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(var(--accent),0.2),_transparent_70%)]"
                    />
                    
                    <div className="relative flex flex-col md:flex-row items-center gap-8 text-center md:text-left">
                        <Avatar className="h-32 w-32 md:h-40 md:w-40 border-4 border-accent shadow-[0_0_40px_rgba(var(--accent),0.3)]">
                            <AvatarImage src="" />
                            <AvatarFallback className="text-4xl font-black bg-black/40">
                                {userProfile.username.charAt(0).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1 space-y-4">
                            <div className="flex flex-col md:flex-row md:items-center gap-4">
                                <h1 className="text-4xl md:text-6xl main-title-3d">{userProfile.username}</h1>
                                <span className="text-4xl">{getFlag(userProfile.countryCode)}</span>
                                {isMe && (
                                    <Badge className="bg-accent/20 text-accent border-accent/40 uppercase font-black tracking-widest text-[10px] h-6">
                                        Eres tú
                                    </Badge>
                                )}
                            </div>
                            
                            <div className="flex flex-wrap justify-center md:justify-start gap-6 text-sm text-white/60">
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-accent" />
                                    <span>{t('profile.member_since')} {userProfile.createdAt ? format(new Date(userProfile.createdAt), 'MMM yyyy') : '---'}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Trophy className="h-4 w-4 text-accent" />
                                    <span>{teams?.length || 0} Equipos Fundados</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <ShieldCheck className="h-4 w-4 text-accent" />
                                    <span className="uppercase font-black text-[10px] tracking-widest">Guerrera Verificada</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </header>

                <div className="space-y-6">
                    <h2 className="text-2xl font-black uppercase text-white flex items-center gap-3">
                        <Users className="text-accent" />
                        {t('profile.my_teams')}
                    </h2>
                    
                    {areTeamsLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {[1,2,3].map(i => <div key={i} className="h-40 rounded-xl bg-white/5 animate-pulse" />)}
                        </div>
                    ) : teams && teams.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {teams.map((team, idx) => (
                                <motion.div 
                                    key={team.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.1 }}
                                >
                                    <Link href={`/teams/${team.id}`}>
                                        <Card className="group glass-bezel border-white/5 hover:border-accent/40 transition-all cursor-pointer overflow-hidden relative">
                                            <div className="absolute top-0 right-0 w-1 h-full bg-accent opacity-0 group-hover:opacity-100 transition-opacity" />
                                            <CardContent className="p-6 space-y-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-16 h-16 bg-muted rounded-xl relative overflow-hidden border border-white/10 shadow-inner">
                                                        {team.logoUrl ? (
                                                            <Image src={team.logoUrl} alt={team.name} fill className="object-cover" />
                                                        ) : (
                                                            <Trophy className="m-auto h-8 w-8 text-white/10" />
                                                        )}
                                                    </div>
                                                    <div className="flex-1">
                                                        <h3 className="font-black text-lg text-white uppercase truncate group-hover:text-accent transition-colors">{team.name}</h3>
                                                        <span className="text-[10px] font-black uppercase text-muted-foreground px-2 py-0.5 bg-white/5 rounded border border-white/10">{team.category}</span>
                                                    </div>
                                                </div>
                                                
                                                <div className="flex justify-between items-end pt-2 border-t border-white/5">
                                                    <div>
                                                        <p className="text-[9px] uppercase font-bold text-white/40">{t('common.funds')}</p>
                                                        <p className="text-xl font-black text-green-400 font-mono">${new Intl.NumberFormat().format(team.virtualCurrency)}</p>
                                                    </div>
                                                    <Button size="sm" variant="outline" className="h-8 text-[10px] font-black uppercase glass-bezel-interactive">
                                                        {t('profile.view_roster')}
                                                        <ExternalLink className="ml-2 h-3 w-3" />
                                                    </Button>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </Link>
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <Card className="glass-bezel border-white/5 py-12 text-center">
                            <CardContent>
                                <Users className="h-12 w-12 text-white/10 mx-auto mb-4" />
                                <p className="text-muted-foreground italic">{t('profile.no_teams')}</p>
                            </CardContent>
                        </Card>
                    )}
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
