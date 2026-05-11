'use client';

import { MainLayout } from '@/components/main-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection, query, where, collectionGroup } from 'firebase/firestore';
import type { ValorQueen, Team, GameSession } from '@/lib/types';
import { calculateOverallScore } from '@/lib/types';
import { Loader2, Trophy, Users, Star, ArrowLeft, Home, Medal, User, Coins } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import Image from 'next/image';
import { format } from 'date-fns';
import { getFlag } from '@/lib/countries';
import { ImpactButton } from '@/components/impact-button';
import { useTranslation } from '@/context/translation-context';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function RankingsPage() {
  const router = useRouter();
  const { firestore } = useFirebase();
  const { t } = useTranslation();

  const playersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    // Solo mostramos en el ranking las jugadoras que tienen valor de mercado
    return query(collection(firestore, 'jugadoras_rookies'), where('cost', '>', 0));
  }, [firestore]);
  const { data: players, isLoading: isPlayersLoading } = useCollection<ValorQueen>(playersQuery);

  const rankedPlayers = useMemo(() => {
    if (!players) return [];
    // Ordenamos por valor de mercado (cost) y luego por puntuación general
    return [...players].sort((a, b) => {
        if (b.cost !== a.cost) return b.cost - a.cost;
        return calculateOverallScore(b.stats) - calculateOverallScore(a.stats);
    });
  }, [players]);

  const allTeamsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collectionGroup(firestore, 'teams');
  }, [firestore]);
  const { data: allTeams, isLoading: isTeamsLoading } = useCollection<Team>(allTeamsQuery);

  const sessionsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'game_sessions'), where('status', '==', 'completed'));
  }, [firestore]);
  const { data: sessions, isLoading: isSessionsLoading } = useCollection<GameSession>(sessionsQuery);

  return (
    <MainLayout>
      <div className="w-full max-w-[1400px] mx-auto space-y-6 md:space-y-8 pb-12 px-2 sm:px-4 overflow-x-hidden">
        <motion.header initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="relative flex flex-col items-start text-left mb-6 md:mb-10">
          <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.2, 0.1], filter: ["blur(40px)", "blur(60px)", "blur(40px)"] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }} className="absolute -top-20 left-0 bg-cyan-500/20 -z-10 rounded-full w-full max-lg h-64" />
          <h1 className="flex flex-col items-start gap-1 font-sans relative">
            <span className="text-3xl md:text-5xl font-black text-white uppercase tracking-tight relative">
              Womens Card Clash
              <motion.span animate={{ opacity: [0, 1, 0], scale: [0.5, 1.5, 0.5], rotate: [0, 90, 0] }} transition={{ duration: 2.5, repeat: Infinity }} className="absolute -top-8 -right-12 text-3xl text-yellow-100 pointer-events-none drop-shadow-[0_0:10px_rgba(255,255,255,0.8)]">✨</motion.span>
            </span>
            <div className="flex items-center gap-3">
               <span className="text-3xl md:text-5xl font-black text-white uppercase tracking-tight">Champions</span>
               <span className="text-4xl md:text-7xl font-black text-cyan-400 drop-shadow-[0_0_20px_rgba(34,211,238,0.7)]">2026</span>
            </div>
          </h1>
          <div className="mt-4"><p className="text-[10px] md:text-xs font-bold text-muted-foreground uppercase tracking-[0.4em] opacity-80 bg-black/40 px-4 md:px-6 py-1.5 rounded-full border border-white/10 backdrop-blur-md">{t('rankings.subtitle')}</p></div>
        </motion.header>

        <Tabs defaultValue="players" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6 md:mb-8 h-auto p-1 bg-white/5 border border-white/10">
            <TabsTrigger value="players" className="flex flex-col sm:flex-row items-center gap-1 md:gap-2 py-2 md:py-3"><Star className="h-3 w-3 md:h-4 md:w-4" /><span className="text-[8px] md:text-xs uppercase font-black tracking-widest">{t('rankings.tab_players')}</span></TabsTrigger>
            <TabsTrigger value="teams" className="flex flex-col sm:flex-row items-center gap-1 md:gap-2 py-2 md:py-3"><Users className="h-3 w-3 md:h-4 md:w-4" /><span className="text-[8px] md:text-xs uppercase font-black tracking-widest">{t('rankings.tab_teams')}</span></TabsTrigger>
            <TabsTrigger value="championships" className="flex flex-col sm:flex-row items-center gap-1 md:gap-2 py-2 md:py-3"><Trophy className="h-3 w-3 md:h-4 md:w-4" /><span className="text-[8px] md:text-xs uppercase font-black tracking-widest">{t('rankings.tab_championships')}</span></TabsTrigger>
          </TabsList>

          <TabsContent value="players" className="animate-in fade-in-50 duration-500">
            <Card className="glass-bezel border-white/10">
              <CardHeader className="p-4 md:p-6"><CardTitle className="text-lg md:text-2xl font-black uppercase text-white">{t('rankings.players_title')}</CardTitle><CardDescription className="text-[10px] md:text-xs">Solo se incluyen jugadoras exclusivas con valor de mercado (&gt;$200).</CardDescription></CardHeader>
              <CardContent className="p-0 sm:p-6">
                {isPlayersLoading ? (
                  <div className="flex justify-center p-8"><Loader2 className="h-10 w-10 animate-spin text-accent" /></div>
                ) : (
                  <div className="w-full overflow-x-auto">
                    <Table>
                        <TableHeader><TableRow className="border-white/10"><TableHead className="w-12 md:w-16 uppercase font-bold text-[9px] md:text-[10px]">{t('rankings.col_pos')}</TableHead><TableHead className="uppercase font-bold text-[9px] md:text-[10px]">{t('rankings.col_name')}</TableHead><TableHead className="uppercase font-bold text-[9px] md:text-[10px]">{t('rankings.col_country')}</TableHead><TableHead className="uppercase font-bold text-[9px] md:text-[10px]">Valor Mercado</TableHead><TableHead className="text-right uppercase font-bold text-[9px] md:text-[10px]">{t('rankings.col_overall')}</TableHead></TableRow></TableHeader>
                        <TableBody>
                        {rankedPlayers.map((player, index) => (
                            <TableRow key={player.id} className="border-white/5 hover:bg-white/5">
                            <TableCell className="font-black text-base md:text-lg">{index === 0 ? <Medal className="text-yellow-400 h-5 w-5 md:h-6 md:w-6 drop-shadow-[0_0_10px_rgba(250,204,21,0.5)]" /> : index === 1 ? <Medal className="text-slate-400 h-5 w-5 md:h-6 md:w-6" /> : index === 2 ? <Medal className="text-amber-600 h-5 w-5 md:h-6 md:w-6" /> : <span className="opacity-40">{index + 1}</span>}</TableCell>
                            <TableCell className="font-bold text-white/90 text-xs md:text-base">{player.name}</TableCell>
                            <TableCell className="text-muted-foreground"><div className="flex items-center gap-2"><span className="text-lg md:text-xl">{getFlag(player.country)}</span><span className="hidden md:inline text-[10px] uppercase">{player.country}</span></div></TableCell>
                            <TableCell>
                                <div className="flex items-center gap-1 text-green-400 font-mono font-black">
                                    <Coins className="h-3 w-3" />
                                    ${new Intl.NumberFormat().format(player.cost)}
                                </div>
                            </TableCell>
                            <TableCell className="text-right font-black text-lg md:text-xl text-accent fire-entry-text">{calculateOverallScore(player.stats)}</TableCell>
                            </TableRow>
                        ))}
                        {rankedPlayers.length === 0 && (<TableRow><TableCell colSpan={5} className="text-center py-12 text-muted-foreground italic text-xs md:text-sm">{t('rankings.no_players')}</TableCell></TableRow>)}
                        </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="teams" className="animate-in fade-in-50 duration-500">
            <Card className="glass-bezel border-white/10">
              <CardHeader className="p-4 md:p-6"><CardTitle className="text-lg md:text-2xl font-black uppercase text-white">{t('rankings.teams_title')}</CardTitle><CardDescription className="text-[10px] md:text-xs">{t('rankings.teams_desc')}</CardDescription></CardHeader>
              <CardContent className="p-4 md:p-6">
                {isTeamsLoading ? (
                  <div className="flex justify-center p-8"><Loader2 className="h-10 w-10 animate-spin text-accent" /></div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                    {allTeams?.map(team => (
                      <motion.div key={team.id} whileHover={{ y: -5 }} className="group">
                        <Link href={`/users/${team.userProfileId}`}>
                            <Card className="bg-black/40 border-white/5 group-hover:border-accent/30 transition-all overflow-hidden relative cursor-pointer">
                                <div className="absolute top-0 right-0 w-1 h-full bg-accent opacity-20" />
                                <CardContent className="p-3 md:p-4 flex items-center gap-3 md:gap-4">
                                    <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg bg-muted relative overflow-hidden border border-white/10 shadow-inner flex-shrink-0">{team.logoUrl ? (<Image src={team.logoUrl} alt={team.name} fill className="object-cover" />) : (<Users className="m-auto h-6 w-6 md:h-7 md:w-7 text-muted-foreground/30" />)}</div>
                                    <div className="flex-1 min-w-0"><p className="font-black text-xs md:text-sm uppercase truncate text-white/90 group-hover:text-accent transition-colors">{team.name}</p><div className="flex items-center gap-1.5 mt-1"><span className="text-[8px] md:text-[9px] text-muted-foreground font-black uppercase tracking-widest">{team.category}</span><span className="text-[8px] text-accent font-black uppercase flex items-center gap-0.5"><User className="h-2 w-2" /> {t('teams.view_owner')}</span></div></div>
                                    <div className="text-right flex-shrink-0"><p className="text-[9px] md:text-xs font-black text-white/40 uppercase leading-none mb-1">{t('common.funds')}</p><p className="text-sm md:text-base font-black text-green-400 font-mono tracking-tighter">{team.isGeneric ? '∞' : `$${new Intl.NumberFormat().format(team.virtualCurrency)}`}</p></div>
                                </CardContent>
                            </Card>
                        </Link>
                      </motion.div>
                    ))}
                    {allTeams?.length === 0 && (<div className="col-span-full text-center py-12 text-muted-foreground italic text-xs md:text-sm">{t('rankings.no_teams')}</div>)}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="championships" className="animate-in fade-in-50 duration-500">
            <Card className="glass-bezel border-white/10">
              <CardHeader className="p-4 md:p-6"><CardTitle className="text-lg md:text-2xl font-black uppercase text-white">{t('rankings.history_title')}</CardTitle><CardDescription className="text-[10px] md:text-xs">{t('rankings.history_desc')}</CardDescription></CardHeader>
              <CardContent className="p-0 sm:p-6">
                {isSessionsLoading ? (
                  <div className="flex justify-center p-8"><Loader2 className="h-10 w-10 animate-spin text-accent" /></div>
                ) : (
                  <div className="w-full overflow-x-auto">
                    <Table>
                        <TableHeader><TableRow className="border-white/10"><TableHead className="uppercase font-bold text-[9px] md:text-[10px]">{t('rankings.col_date')}</TableHead><TableHead className="uppercase font-bold text-[9px] md:text-[10px]">{t('rankings.col_code')}</TableHead><TableHead className="uppercase font-bold text-[9px] md:text-[10px]">{t('rankings.col_winner')}</TableHead><TableHead className="text-right uppercase font-bold text-[9px] md:text-[10px]">{t('rankings.col_participants')}</TableHead></TableRow></TableHeader>
                        <TableBody>
                        {sessions?.map(session => {
                            const winnerState = Object.values(session.playerStates).sort((a,b) => b.score - a.score)[0];
                            const winnerId = session.playerProfileIds.find(pid => session.playerStates[pid].username === winnerState?.username);
                            return (
                            <TableRow key={session.id} className="border-white/5 hover:bg-white/5 transition-colors">
                                <TableCell className="text-white/60 text-[10px] md:text-xs font-medium">{session.createdAt ? format(new Date(session.createdAt), 'dd/MM/yy') : 'N/A'}</TableCell>
                                <TableCell className="font-mono text-accent text-[10px] md:text-xs font-bold tracking-tighter">{session.sessionCode}</TableCell>
                                <TableCell><Link href={winnerId ? `/users/${winnerId}` : '#'}><div className="flex items-center gap-2 md:gap-3 group/winner"><div className="h-5 w-5 md:h-6 md:w-6 rounded-full bg-yellow-400/20 flex items-center justify-center border border-yellow-400/40"><Trophy className="h-2.5 w-2.5 md:h-3 md:w-3 text-yellow-500" /></div><span className="font-black text-[10px] md:text-sm uppercase truncate max-w-[80px] md:max-w-none flex items-center gap-1 md:gap-2 text-white/90 group-hover/winner:text-accent transition-colors">{getFlag(winnerState?.countryCode)} {winnerState?.username || '---'}</span></div></Link></TableCell>
                                <TableCell className="text-right"><Badge variant="secondary" className="bg-white/5 text-white/70 font-black px-2 md:px-3 py-0.5 md:py-1 rounded-sm text-[8px] md:text-[9px] border-white/10">{session.playerProfileIds.length}</Badge></TableCell>
                            </TableRow>
                            )
                        })}
                        {sessions?.length === 0 && (<TableRow><TableCell colSpan={4} className="text-center py-12 text-muted-foreground italic text-xs md:text-sm">{t('rankings.no_championships')}</TableCell></TableRow>)}
                        </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="mt-8 md:mt-12 flex flex-col md:flex-row justify-between items-center gap-4 md:gap-6 border-t border-white/5 pt-6 md:pt-8">
            <ImpactButton onClick={() => router.back()} icon={ArrowLeft} className="w-full md:w-auto">
                {t('common.back_prev')}
            </ImpactButton>
            <ImpactButton href="/dashboard" icon={Home} className="w-full md:w-auto">
                {t('common.main_menu')}
            </ImpactButton>
        </div>
      </div>
    </MainLayout>
  );
}
