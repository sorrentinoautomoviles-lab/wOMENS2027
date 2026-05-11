'use client';

import { Suspense, useMemo, useState } from 'react';
import { MainLayout } from '@/components/main-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Home, Loader2, MinusCircle, PlusCircle, Coins, ShoppingCart, Users, Trophy, Flag } from 'lucide-react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  useFirebase,
  useUser,
  useDoc,
  useCollection,
  useMemoFirebase,
  addDocumentNonBlocking,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking,
} from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import type { Team, ValorQueen as Jugadora, TeamRosterEntry } from '@/lib/types';
import { PlayerCard } from '@/components/player-card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ImpactButton } from '@/components/impact-button';
import { useTranslation } from '@/context/translation-context';
import Image from 'next/image';

const ROSTER_SIZE = 10;

function ManageTeamContent() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const teamId = params.id as string;
  const ownerIdFromUrl = searchParams.get('owner');
  
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const { t } = useTranslation();

  const ownerId = ownerIdFromUrl || user?.uid;

  const teamRef = useMemoFirebase(() => {
    if (!firestore || !ownerId || !teamId) return null;
    return doc(firestore, 'user_profiles', ownerId, 'teams', teamId);
  }, [firestore, ownerId, teamId]);
  
  const { data: team, isLoading: isTeamLoading } = useDoc<Team>(teamRef);

  const rosterEntriesRef = useMemoFirebase(() => {
    if (!teamRef) return null;
    return collection(teamRef, 'roster_entries');
  }, [teamRef]);
  const { data: rosterEntries, isLoading: isRosterLoading } = useCollection<TeamRosterEntry>(rosterEntriesRef);

  const marketPlayersRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'jugadoras_rookies');
  }, [firestore]);
  const { data: allMarketPlayers, isLoading: isMarketLoading } = useCollection<Jugadora>(marketPlayersRef);
  
  const rosterJugadoraIds = useMemo(() => rosterEntries?.map(e => e.jugadoraId) ?? [], [rosterEntries]);
  const rosterJugadoras = useMemo(
    () => allMarketPlayers?.filter(p => rosterJugadoraIds.includes(p.id)) ?? [],
    [allMarketPlayers, rosterJugadoraIds]
  );

  // REGLA DE MERCADO: 
  // Equipos de Usuario: Solo jugadoras libres (teamId === null)
  // Academia/Selecciones: Todas las jugadoras
  const availablePlayers = useMemo(() => {
      if (!allMarketPlayers || !team) return [];
      const isNonUserTeam = team.type === 'generic' || team.type === 'selection';
      
      if (isNonUserTeam) {
          return allMarketPlayers.filter(p => !rosterJugadoraIds.includes(p.id));
      }
      return allMarketPlayers.filter(p => p.teamId === null && !rosterJugadoraIds.includes(p.id));
  }, [allMarketPlayers, rosterJugadoraIds, team]);
  
  const isLoading = isTeamLoading || isRosterLoading || isMarketLoading;

  const handleAddPlayer = async (player: Jugadora) => {
    if (!team || !ownerId || !firestore || !teamRef) return;
    if (rosterJugadoraIds.length >= ROSTER_SIZE) {
      toast({ variant: 'destructive', title: t('teams.full'), description: `Máximo ${ROSTER_SIZE} jugadoras.` });
      return;
    }
    
    const isNonUserTeam = team.type === 'generic' || team.type === 'selection';

    if (!isNonUserTeam && team.virtualCurrency < player.cost) {
      toast({ variant: 'destructive', title: t('teams.no_funds'), description: "Necesitas más capital para este fichaje." });
      return;
    }

    try {
      if (!isNonUserTeam) {
        // Bloquear exclusividad para equipos de usuario
        const playerRef = doc(firestore, 'jugadoras_rookies', player.id);
        updateDocumentNonBlocking(playerRef, { teamId: team.id });
        updateDocumentNonBlocking(teamRef, { virtualCurrency: team.virtualCurrency - player.cost });
      }

      await addDocumentNonBlocking(collection(teamRef, 'roster_entries'), {
        jugadoraId: player.id,
        isStarter: rosterJugadoraIds.length < 5,
        rosterPosition: rosterJugadoraIds.length,
        createdAt: new Date().toISOString(),
      });
      toast({ title: t('common.success'), description: `${player.name} fichada.` });
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Error de Fichaje', description: e.message });
    }
  };

  const handleRemovePlayer = async (player: Jugadora) => {
    if (!team || !ownerId || !firestore || !rosterEntries || !teamRef) return;
    const entry = rosterEntries.find(e => e.jugadoraId === player.id);
    if (!entry) return;
    
    const isNonUserTeam = team.type === 'generic' || team.type === 'selection';

    try {
      if (!isNonUserTeam) {
        const playerRef = doc(firestore, 'jugadoras_rookies', player.id);
        updateDocumentNonBlocking(playerRef, { teamId: null });
        updateDocumentNonBlocking(teamRef, { virtualCurrency: team.virtualCurrency + player.cost });
      }
      await deleteDocumentNonBlocking(doc(teamRef, 'roster_entries', entry.id));
      toast({ title: t('common.success'), description: `${player.name} liberada.` });
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Error al liberar', description: e.message });
    }
  };

  if (isLoading) return <div className="flex h-screen items-center justify-center bg-background"><Loader2 className="h-12 w-12 animate-spin text-accent" /></div>;
  if (!team) return <div className="text-center p-20 main-title-3d text-2xl">{t('teams.not_found')}</div>;

  return (
    <div className="min-h-screen flex flex-col bg-background relative overflow-x-hidden">
        <header className="sticky top-0 w-full flex justify-between items-center bg-black/95 backdrop-blur-xl border-b border-white/5 p-4 z-[100] shadow-2xl">
            <div className="flex items-center gap-4">
                <div className="relative aspect-square w-14 rounded-xl overflow-hidden border-2 border-primary shadow-[0_0_20px_rgba(var(--primary),0.2)] bg-black/40 flex items-center justify-center">
                    {team.logoUrl ? <Image src={team.logoUrl} alt="" fill className="object-cover" /> : <Trophy className="h-6 w-6 text-white/10" />}
                </div>
                <div className="flex flex-col">
                    <h1 className="text-xl md:text-3xl font-black text-white uppercase tracking-tight leading-none">{team.name}</h1>
                    <div className="flex items-center gap-2 mt-1.5">
                        <Badge variant="outline" className={cn(
                            "text-[8px] font-black uppercase h-4 px-2", 
                            team.type === 'generic' ? "border-cyan-400 text-cyan-400" : 
                            team.type === 'selection' ? "border-pink-500 text-pink-500" : "border-accent/40 text-accent"
                        )}>
                            {team.type === 'generic' ? "ACADEMIA" : team.type === 'selection' ? "SELECCIÓN" : `CAT ${team.category.toUpperCase()}`}
                        </Badge>
                        <span className="text-[10px] font-black text-white/30 uppercase tracking-widest">{rosterJugadoras.length} / {ROSTER_SIZE}</span>
                    </div>
                </div>
            </div>

            <div className="text-right bg-white/5 px-4 py-2 rounded-xl border border-white/5 shadow-inner">
                <p className="text-[8px] md:text-[10px] uppercase font-black text-muted-foreground tracking-widest mb-1">
                    {team.type === 'user' ? t('teams.available_funds') : "RECOMPENSA SPARRING"}
                </p>
                <div className="flex items-center gap-2 justify-end">
                    <Coins className={cn("h-4 w-4", team.type === 'user' ? "text-green-400" : "text-yellow-400")} />
                    <span className={cn("text-2xl md:text-4xl font-black font-mono tracking-tighter tabular-nums leading-none", team.type === 'user' ? "text-green-400" : "text-yellow-400")}>
                        {team.type === 'user' ? `$${new Intl.NumberFormat().format(team.virtualCurrency)}` : `$${new Intl.NumberFormat().format(team.sparringValue || 0)}`}
                    </span>
                </div>
            </div>
        </header>

        <main className="flex-1 flex flex-col pt-4 pb-32">
            <Tabs defaultValue="roster" className="w-full">
                <div className="px-4 mb-8">
                    <TabsList className="grid w-full grid-cols-2 bg-black/40 border border-white/10 h-14 p-1 rounded-2xl">
                        <TabsTrigger value="roster" className="uppercase font-black text-[10px] md:text-xs tracking-[0.2em] gap-3 rounded-xl transition-all data-[state=active]:bg-primary data-[state=active]:text-black">
                            <Users className="h-4 w-4" /> {t('teams.my_roster')}
                        </TabsTrigger>
                        <TabsTrigger value="market" className="uppercase font-black text-[10px] md:text-xs tracking-[0.2em] gap-3 rounded-xl transition-all data-[state=active]:bg-accent data-[state=active]:text-black">
                            <ShoppingCart className="h-4 w-4" /> {t('teams.market_title')}
                        </TabsTrigger>
                    </TabsList>
                </div>

                <div className="px-4">
                    <TabsContent value="roster" className="m-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6 md:gap-8">
                            <AnimatePresence mode="popLayout">
                                {rosterJugadoras.map((p, idx) => (
                                    <motion.div 
                                        key={p.id} 
                                        initial={{ opacity: 0, scale: 0.8, y: 30 }} 
                                        animate={{ opacity: 1, scale: 1, y: 0 }} 
                                        exit={{ opacity: 0, scale: 0.5, filter: 'blur(10px)' }}
                                        transition={{ delay: idx * 0.04, type: 'spring', stiffness: 200 }}
                                        className="relative group aspect-[3/4]"
                                    >
                                        <PlayerCard player={p} expandable={true} />
                                        <div className="absolute inset-0 bg-black/90 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-all duration-300 rounded-xl backdrop-blur-md z-50 border-2 border-red-500/50">
                                            <div className="p-4 text-center">
                                                <p className="text-white font-black text-sm uppercase mb-6 tracking-tighter drop-shadow-lg">¿LIBERAR CONTRATO?</p>
                                                <Button 
                                                    variant="destructive" 
                                                    size="lg" 
                                                    onClick={() => handleRemovePlayer(p)}
                                                    className="w-full h-12 font-black uppercase text-[10px] shadow-[0_0_30px_rgba(239,68,68,0.4)] border border-white/20"
                                                >
                                                    <MinusCircle className="h-4 w-4 mr-2" /> {t('teams.release')}
                                                </Button>
                                                <p className="text-[9px] text-white/40 mt-4 uppercase font-bold">
                                                    {team.type === 'user' ? "Recuperas el 100%" : "Baja Oficial"}
                                                </p>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                            {rosterJugadoras.length === 0 && (
                                <div className="col-span-full h-[400px] flex flex-col items-center justify-center border-4 border-dashed border-white/5 rounded-3xl bg-white/5">
                                    <Users className="h-16 w-16 text-white/10 mb-6" />
                                    <p className="text-white/40 font-black uppercase tracking-[0.3em] text-sm italic">Escuadrón Vacío</p>
                                    <p className="text-[10px] text-white/20 mt-4 uppercase font-bold tracking-widest">Ve al mercado para reclutar guerreras</p>
                                </div>
                            )}
                        </div>
                    </TabsContent>

                    <TabsContent value="market" className="m-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6 md:gap-8">
                            {availablePlayers?.map((p, idx) => {
                                const canAfford = team.type !== 'user' || team.virtualCurrency >= p.cost;
                                return (
                                    <motion.div 
                                        key={p.id}
                                        initial={{ opacity: 0, y: 40 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: (idx % 6) * 0.05 }}
                                        className="relative aspect-[3/4] group"
                                    >
                                        <PlayerCard player={p} expandable={true} />
                                        <div className="absolute inset-0 bg-black/90 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center p-6 transition-all duration-300 rounded-xl backdrop-blur-md z-50 border-2 border-accent/40">
                                            <div className="text-center mb-8">
                                                <p className="text-[10px] font-black uppercase text-accent/60 tracking-widest mb-2">
                                                    {team.type === 'user' ? "Presupuesto Requerido" : "Fichaje Directo"}
                                                </p>
                                                <p className="text-3xl font-black text-white font-mono tracking-tighter shadow-sm">
                                                    {team.type === 'user' ? `$${new Intl.NumberFormat().format(p.cost)}` : "SIN COSTO"}
                                                </p>
                                            </div>
                                            <Button 
                                                size="lg" 
                                                onClick={() => handleAddPlayer(p)} 
                                                disabled={!canAfford || rosterJugadoraIds.length >= ROSTER_SIZE}
                                                className="w-full h-14 font-black uppercase text-[11px] bg-accent text-accent-foreground shadow-[0_0_30px_rgba(var(--accent),0.4)] border-t-2 border-white/30"
                                            >
                                                <PlusCircle className="h-4 w-4 mr-2" /> {t('teams.fichar')}
                                            </Button>
                                            {!canAfford && <p className="text-[9px] text-red-500 mt-4 font-black uppercase tracking-widest animate-pulse">Fondos Insuficientes</p>}
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    </TabsContent>
                </div>
            </Tabs>
        </main>

        <footer className="fixed bottom-0 w-full p-4 bg-gradient-to-t from-black via-black/95 to-transparent border-t border-white/10 z-[110] flex items-center justify-between gap-4">
            <Button 
                variant="ghost" 
                onClick={() => router.push('/teams')} 
                className="h-16 px-6 md:px-10 border border-white/10 text-white/40 font-black uppercase text-[10px] glass-bezel-interactive"
            >
                <ArrowLeft className="h-5 w-5 mr-3" /> {t('common.back')}
            </Button>
            
            <div className="hidden md:flex flex-1 justify-center">
                <div className="bg-black/80 px-8 py-3 rounded-full border border-white/10 flex items-center gap-8 shadow-2xl">
                    <div className="flex flex-col items-center">
                        <span className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em] mb-1">{t('teams.my_roster')}</span>
                        <div className="flex items-center gap-2">
                             <span className={cn("text-xl font-black font-mono", rosterJugadoraIds.length === ROSTER_SIZE ? "text-green-400" : "text-white")}>
                                {rosterJugadoraIds.length} <span className="text-sm text-white/20">/</span> {ROSTER_SIZE}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <ImpactButton href="/dashboard" icon={Home} className="min-w-[180px] h-16 border-accent/20">
                {t('common.main_menu')}
            </ImpactButton>
        </footer>
    </div>
  );
}

export default function ManageTeamPage() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center bg-background"><Loader2 className="h-12 w-12 animate-spin text-accent" /></div>}>
        <ManageTeamContent />
    </Suspense>
  );
}
