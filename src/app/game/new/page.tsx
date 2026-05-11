'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirebase, useUser, setDocumentNonBlocking, useDoc, useMemoFirebase, useCollection } from '@/firebase';
import { collection, doc, getDocs } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { MainLayout } from '@/components/main-layout';
import { Loader2, Home, ArrowLeft, Timer, Coffee, ShieldCheck } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import Link from 'next/link';
import type { UserProfile, Team, GameLengthMode, JugadoraGameStats } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { ImpactButton } from '@/components/impact-button';
import { useTranslation } from '@/context/translation-context';
import { Switch } from '@/components/ui/switch';


function generateSessionCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export default function NewGamePage() {
  const router = useRouter();
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [maxPlayers, setMaxPlayers] = useState(2);
  const [roundsPerQuarter, setRoundsPerQuarter] = useState(15);
  const [gameLengthMode, setGameLengthMode] = useState<GameLengthMode>('4_quarters');
  const [overtimeEnabled, setOvertimeEnabled] = useState(true);
  const [timeoutDuration, setTimeoutDuration] = useState(30);
  const [intermissionDuration, setIntermissionDuration] = useState(45);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState('');

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'user_profiles', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  const userTeamsQuery = useMemoFirebase(() => {
      if (!firestore || !user) return null;
      return collection(firestore, 'user_profiles', user.uid, 'teams');
  }, [firestore, user]);
  const { data: userTeams, isLoading: areTeamsLoading } = useCollection<Team>(userTeamsQuery);

  const handleCreateGame = async () => {
    if (!user || !userProfile || !selectedTeamId || !userTeams) {
      toast({
          variant: 'destructive',
          title: t('common.error'),
          description: t('game.create.select_team'),
      });
      return;
    }
    setIsCreating(true);

    try {
        const selectedTeam = userTeams.find(t => t.id === selectedTeamId);
        if (!selectedTeam) {
            toast({ variant: 'destructive', title: t('common.error') });
            setIsCreating(false);
            return;
        }

        const rosterSnapshot = await getDocs(collection(firestore, 'user_profiles', user.uid, 'teams', selectedTeamId, 'roster_entries'));
        const rosterEntries = rosterSnapshot.docs.map(doc => ({
            id: doc.data().jugadoraId as string,
            isStarter: doc.data().isStarter as boolean,
            isJoker: doc.data().isJoker as boolean 
        }));

        const teamRosterIds = rosterEntries.map(e => e.id);
        const savedStarters = rosterEntries.filter(e => e.isStarter).map(e => e.id).slice(0, 5);
        const savedJoker = rosterEntries.find(e => e.isJoker)?.id || (teamRosterIds.find(id => !savedStarters.includes(id)) || null);

        if (teamRosterIds.length < 6) {
            toast({
                variant: 'destructive',
                title: t('game.incomplete_team'),
                description: t('game.need_players'),
            });
            setIsCreating(false);
            return;
        }

        const numberOfRounds = 4 * roundsPerQuarter;

        const initialPlayerStats: { [jugadoraId: string]: JugadoraGameStats } = {};
        teamRosterIds.forEach(jugadoraId => {
            initialPlayerStats[jugadoraId] = {
                pointsWon: 0,
                pointsLost: 0,
                pointsByCat: {}
            };
        });

        const sessionCode = generateSessionCode();
        const gameSessionsColRef = collection(firestore, 'game_sessions');
        const newGameRef = doc(gameSessionsColRef);
        const gameId = newGameRef.id;

        const gameSessionData = {
          id: gameId,
          sessionCode,
          hostUserProfileId: user.uid,
          hostUsername: userProfile.username,
          hostCountryCode: userProfile.countryCode || 'OT',
          playerProfileIds: [user.uid],
          status: 'waiting',
          minPlayers: maxPlayers,
          maxPlayers: maxPlayers,
          numberOfRounds: numberOfRounds,
          roundsPerQuarter: roundsPerQuarter,
          gameMode: '4_quarters',
          overtimeEnabled: overtimeEnabled,
          battleMode: 'basic',
          roundDurationSeconds: 5,
          timeoutDuration: timeoutDuration,
          intermissionDuration: intermissionDuration,
          createdAt: new Date().toISOString(),
          currentRound: 0,
          currentBattle: null,
          playerStates: {
            [user.uid]: {
              score: 0,
              isReady: false,
              starters: savedStarters, 
              team: teamRosterIds,
              teamId: selectedTeamId,
              teamLogoUrl: selectedTeam.logoUrl,
              teamCategory: selectedTeam.category || 'D',
              username: userProfile.username,
              countryCode: userProfile.countryCode || 'OT',
              strategy: { style: 'neutral', preferredCategories: [], comodines: {}, doubleMarking: [] },
              timeoutsRemaining: 2,
              jokerId: savedJoker, 
              jokersRemaining: 4,
              jokerUsedInQuarter: false,
            }
          },
          gameStats: {
            [user.uid]: initialPlayerStats
          }
        };

        setDocumentNonBlocking(newGameRef, gameSessionData, { merge: false });
        router.push(`/game/${gameId}`);
        
    } catch (error) {
      console.error("Error creating game session:", error);
      toast({ variant: 'destructive', title: t('common.error') });
      setIsCreating(false);
    }
  };

  return (
    <MainLayout>
      <div className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto pb-12">
        <Card className="w-full glass-bezel border-white/10 shadow-2xl">
          <CardHeader>
            <CardTitle className="font-headline text-3xl main-title-3d">{t('game.create.title')}</CardTitle>
            <CardDescription>{t('game.create.desc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="team" className="text-xs uppercase font-bold text-accent tracking-widest">{t('game.create.select_team')}</Label>
              <Select value={selectedTeamId} onValueChange={setSelectedTeamId} disabled={areTeamsLoading || !userTeams}>
                <SelectTrigger id="team" className="bg-white/5 border-white/10">
                  <SelectValue placeholder={t('game.create.choose_placeholder')} />
                </SelectTrigger>
                <SelectContent>
                  {userTeams && userTeams.map(team => (
                    <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="max-players" className="text-[10px] uppercase font-bold text-white/60">{t('game.create.max_players')}</Label>
                <Select value={String(maxPlayers)} onValueChange={(value) => setMaxPlayers(Number(value))}>
                  <SelectTrigger id="max-players" className="bg-white/5 border-white/10">
                    <SelectValue placeholder="..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2">{t('game.create.num_players').replace('{{n}}', '2')}</SelectItem>
                    <SelectItem value="3">{t('game.create.num_players').replace('{{n}}', '3')}</SelectItem>
                    <SelectItem value="4">{t('game.create.num_players').replace('{{n}}', '4')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-3 flex flex-col justify-center bg-white/5 p-3 rounded-lg border border-white/5">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] uppercase font-bold text-white/60">¿Habilitar Alargue?</Label>
                    <Switch checked={overtimeEnabled} onCheckedChange={setOvertimeEnabled} />
                  </div>
                  <p className="text-[8px] text-white/30 italic">Si el marcador queda igualado al final del 4º cuarto.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="rounds-per-quarter" className="text-[10px] uppercase font-bold text-white/60">{t('game.create.rds_quarter')}</Label>
                    <Select value={String(roundsPerQuarter)} onValueChange={(value) => setRoundsPerQuarter(Number(value))}>
                    <SelectTrigger id="rounds-per-quarter" className="bg-white/5 border-white/10">
                        <SelectValue placeholder="..." />
                    </SelectTrigger>
                    <SelectContent>
                        {[10, 15, 20, 25].map(rounds => (
                        <SelectItem key={rounds} value={String(rounds)}>{rounds} {t('game.create.rds')}</SelectItem>
                        ))}
                    </SelectContent>
                    </Select>
                </div>
                
                <div className="space-y-2">
                    <Label htmlFor="timeout-dur" className="text-[10px] uppercase font-bold text-white/60 flex items-center gap-1">
                        <Timer className="h-3 w-3" /> {t('game.create.timeout_dur')}
                    </Label>
                    <Select value={String(timeoutDuration)} onValueChange={(v) => setTimeoutDuration(Number(v))}>
                        <SelectTrigger id="timeout-dur" className="bg-white/5 border-white/10">
                            <SelectValue placeholder="..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="30">30 {t('game.create.seg')}</SelectItem>
                            <SelectItem value="45">45 {t('game.create.seg')}</SelectItem>
                            <SelectItem value="60">60 {t('game.create.seg')}</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="intermission-dur" className="text-[10px] uppercase font-bold text-white/60 flex items-center gap-1">
                        <Coffee className="h-3 w-3" /> {t('game.create.intermission_dur')}
                    </Label>
                    <Select value={String(intermissionDuration)} onValueChange={(v) => setIntermissionDuration(Number(v))}>
                        <SelectTrigger id="intermission-dur" className="bg-white/5 border-white/10">
                            <SelectValue placeholder="..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="45">45 {t('game.create.seg')}</SelectItem>
                            <SelectItem value="60">60 {t('game.create.seg')}</SelectItem>
                            <SelectItem value="90">90 {t('game.create.seg')}</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
          </CardContent>
          <CardFooter>
            <ImpactButton 
                onClick={handleCreateGame} 
                disabled={isCreating || !userProfile || !selectedTeamId} 
                className="w-full"
            >
              {isCreating ? t('game.create.starting_arena') : t('game.create.launch_btn')}
            </ImpactButton>
          </CardFooter>
        </Card>
        
        <div className="mt-8 flex flex-col md:flex-row justify-between items-center gap-6 border-t border-white/5 pt-8 w-full">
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
