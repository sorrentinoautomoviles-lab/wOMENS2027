'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFirebase, useUser, setDocumentNonBlocking } from '@/firebase';
import { collection, doc, getDocs } from 'firebase/firestore';
import { MainLayout } from '@/components/main-layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, Home, Trophy, Ghost, Cpu, Zap, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '@/context/translation-context';
import { ImpactButton } from '@/components/impact-button';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import type { Team, ValorQueen, InGameJugadoraStats as InGameJugStats } from '@/lib/types';
import { calculateEnergy } from '@/lib/types';
import { useSound } from '@/context/sound-context';

export default function SimpleGameSelectionPage() {
    const router = useRouter();
    const { firestore } = useFirebase();
    const { user } = useUser();
    const { t } = useTranslation();
    const { playRouletteSpin, playSound, playBattleStartVoice } = useSound();
    
    const [isCreating, setIsCreating] = useState(false);
    const [isProvisioning, setIsProvisioning] = useState(true);
    const [availablePlayers, setAvailablePlayers] = useState<ValorQueen[]>([]);
    const [genericTeams, setGenericTeams] = useState<Team[]>([]);
    
    // Roulette States
    const [isSpinning, setIsSpinning] = useState(false);
    const [selectedUserTeam, setSelectedUserTeam] = useState<Team | null>(null);
    const [rouletteIndex, setRouletteIndex] = useState(0);
    const [finalRival, setFinalRival] = useState<Team | null>(null);

    useEffect(() => {
        const loadGenericTeams = async () => {
            if (!firestore) return;
            try {
                const playersSnap = await getDocs(collection(firestore, 'jugadoras_rookies'));
                const allPlayers = playersSnap.docs.map(d => ({ ...d.data(), id: d.id } as ValorQueen));
                setAvailablePlayers(allPlayers);

                const teamsSnap = await getDocs(collection(firestore, 'standard_teams'));
                const teams = teamsSnap.docs.map(d => ({ ...d.data(), id: d.id } as Team));
                setGenericTeams(teams);
            } catch (e) {
                console.error("Error loading generic teams:", e);
            } finally {
                setIsProvisioning(false);
            }
        };
        loadGenericTeams();
    }, [firestore]);

    const startRoulette = (school: Team) => {
        if (isSpinning) return;
        setSelectedUserTeam(school);
        setIsSpinning(true);
        playRouletteSpin();

        const otherSchools = genericTeams.filter(s => s.id !== school.id);
        if (otherSchools.length === 0) {
            finishSelection(school, school);
            return;
        }

        let iterations = 0;
        const maxIterations = 15 + Math.floor(Math.random() * 10);
        
        const interval = setInterval(() => {
            setRouletteIndex(prev => (prev + 1) % otherSchools.length);
            iterations++;
            
            if (iterations >= maxIterations) {
                clearInterval(interval);
                const rival = otherSchools[rouletteIndex % otherSchools.length];
                setFinalRival(rival);
                setTimeout(() => {
                    finishSelection(school, rival);
                }, 1500);
            }
        }, 120);
    };

    const finishSelection = async (userSchool: Team, rivalSchool: Team) => {
        if (!user || !firestore || isCreating) return;
        setIsCreating(true);
        playSound('tap');
        playBattleStartVoice();

        try {
            const getRoster = (pool: ValorQueen[]) => {
                const shuffled = [...pool].sort(() => 0.5 - Math.random());
                return shuffled.slice(0, 10).map(p => p.id);
            };

            const userTeamIds = getRoster(availablePlayers);
            const machineTeamIds = getRoster(availablePlayers);

            const initialInGameStats: { [jugadoraId: string]: InGameJugStats } = {};
            [...userTeamIds, ...machineTeamIds].forEach(id => {
                const p = availablePlayers.find(pl => pl.id === id);
                if (p) {
                    const energy = calculateEnergy(p.stats);
                    initialInGameStats[id] = {
                        initialStats: JSON.parse(JSON.stringify(p.stats)),
                        currentStats: JSON.parse(JSON.stringify(p.stats)),
                        initialEnergy: energy, currentEnergy: energy
                    };
                }
            });

            const sessionCode = `SIM-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
            const gameSessionsColRef = collection(firestore, 'game_sessions');
            const newGameRef = doc(gameSessionsColRef);
            const gameId = newGameRef.id;
            
            const gameSessionData = {
                id: gameId,
                sessionCode,
                hostUserProfileId: user.uid,
                hostUsername: user.displayName || 'Guerrera',
                hostCountryCode: 'OT',
                playerProfileIds: [user.uid, 'machine-ai'],
                status: 'strategy',
                isSimpleGame: true,
                minPlayers: 2,
                maxPlayers: 2,
                numberOfRounds: 60, // 4 quarters * 15
                roundsPerQuarter: 15,
                gameMode: '4_quarters',
                overtimeEnabled: true, // Siempre alargue contra máquina
                battleMode: 'basic',
                roundDurationSeconds: 5,
                timeoutDuration: 30,
                intermissionDuration: 45,
                createdAt: new Date().toISOString(),
                currentRound: 0,
                currentBattle: null,
                playerStates: {
                    [user.uid]: {
                        score: 0,
                        isReady: false,
                        starters: userTeamIds.slice(0, 5),
                        team: userTeamIds,
                        teamId: userSchool.id,
                        teamLogoUrl: userSchool.logoUrl,
                        teamCategory: userSchool.category || 'D',
                        username: user.displayName || 'Jugadora',
                        strategy: { style: 'neutral', preferredCategories: [], doubleMarking: [] },
                        timeoutsRemaining: 2,
                        jokerId: userTeamIds[9],
                        jokersRemaining: 4,
                        jokerUsedInQuarter: false,
                    },
                    ['machine-ai']: {
                        score: 0,
                        isReady: false,
                        starters: machineTeamIds.slice(0, 5),
                        team: machineTeamIds,
                        teamId: rivalSchool.id,
                        teamLogoUrl: rivalSchool.logoUrl,
                        teamCategory: rivalSchool.category || 'D',
                        username: `${rivalSchool.name} (IA)`,
                        strategy: { style: 'neutral', preferredCategories: [], doubleMarking: [] },
                        timeoutsRemaining: 2,
                        jokerId: machineTeamIds[9],
                        jokersRemaining: 4,
                        jokerUsedInQuarter: false,
                    }
                },
                gameStats: {
                    [user.uid]: {},
                    ['machine-ai']: {}
                },
                inGamePlayerStats: initialInGameStats
            };

            setDocumentNonBlocking(newGameRef, gameSessionData, { merge: false });
            router.push(`/game/${gameId}`);

        } catch (error: any) {
            console.error("Error starting simple game:", error);
            setIsCreating(false);
        }
    };

    if (isProvisioning) {
        return (
            <MainLayout>
                <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
                    <Loader2 className="h-16 w-16 animate-spin text-accent" />
                    <p className="text-accent font-black uppercase tracking-widest animate-pulse">{t('common.loading')}</p>
                </div>
            </MainLayout>
        );
    }

    return (
        <MainLayout>
            <div className="max-w-6xl mx-auto space-y-10 pb-20">
                <AnimatePresence mode="wait">
                    {!isSpinning ? (
                        <motion.div 
                            key="selection-grid"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-10"
                        >
                            <header className="relative text-center py-8">
                                <h1 className="text-4xl md:text-7xl main-title-3d">{t('game.simple_title')}</h1>
                                <p className="text-white/60 max-w-2xl mx-auto italic mt-4">{t('game.simple_desc')}</p>
                            </header>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {genericTeams.map((school, idx) => (
                                    <motion.div
                                        key={school.id}
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ delay: idx * 0.05 }}
                                        whileHover={{ y: -8 }}
                                    >
                                        <Card className="glass-bezel border-white/5 hover:border-accent/40 transition-all cursor-pointer overflow-hidden group h-full flex flex-col" onClick={() => startRoulette(school)}>
                                            <div className="aspect-video relative overflow-hidden">
                                                <Image src={school.logoUrl || 'https://picsum.photos/seed/team/400/300'} alt={school.name} fill className="object-cover group-hover:scale-110 transition-transform duration-700 opacity-60" />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                                                <div className="absolute bottom-4 left-4 flex flex-col items-start gap-1">
                                                    <div className="flex items-center gap-2">
                                                        <div className="h-8 w-8 rounded-full border-2 border-accent flex items-center justify-center bg-black/60 backdrop-blur-md">
                                                            <Trophy className="h-4 w-4 text-accent" />
                                                        </div>
                                                        <Badge className="bg-cyan-600 text-white font-black text-[9px] tracking-widest px-2">GENÉRICO OFICIAL</Badge>
                                                    </div>
                                                    <Badge variant="outline" className="bg-black/60 border-white/20 text-white font-bold text-[8px] uppercase px-1.5 ml-10">CATEGORÍA {school.category || 'D'}</Badge>
                                                </div>
                                            </div>
                                            <CardHeader className="flex-1">
                                                <CardTitle className="text-xl font-headline font-bold text-white group-hover:text-accent transition-colors uppercase tracking-tight">{school.name}</CardTitle>
                                                <CardDescription className="text-xs text-white/50 line-clamp-2">{school.description}</CardDescription>
                                            </CardHeader>
                                            <CardFooter className="pt-0">
                                                <Button className="w-full glass-bezel-interactive bg-white/5 border-white/10 group-hover:bg-accent group-hover:text-accent-foreground font-black uppercase text-xs">
                                                    ELEGIR ESCUELA
                                                </Button>
                                            </CardFooter>
                                        </Card>
                                    </motion.div>
                                ))}
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div 
                            key="roulette-view"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex flex-col items-center justify-center py-20 gap-12"
                        >
                            <div className="flex flex-col md:flex-row items-center gap-20">
                                <div className="text-center space-y-4">
                                    <p className="text-accent font-black uppercase tracking-widest text-xs">Tu Equipo</p>
                                    <div className="relative w-40 h-40 rounded-full border-4 border-accent overflow-hidden shadow-[0_0_30px_rgba(var(--accent),0.4)]">
                                        <Image src={selectedUserTeam?.logoUrl || ''} alt="" fill className="object-cover" />
                                    </div>
                                    <h3 className="text-xl font-black uppercase text-white">{selectedUserTeam?.name}</h3>
                                </div>

                                <div className="relative">
                                    <Zap className="h-12 w-12 text-yellow-400 animate-pulse" />
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-yellow-400/20 blur-2xl rounded-full" />
                                </div>

                                <div className="text-center space-y-4">
                                    <p className="text-cyan-400 font-black uppercase tracking-widest text-xs">Sorteando Rival...</p>
                                    <div className="relative w-40 h-40 rounded-full border-4 border-cyan-500 overflow-hidden shadow-[0_0_30px_rgba(6,182,212,0.4)] bg-black">
                                        <AnimatePresence mode="popLayout">
                                            <motion.div
                                                key={rouletteIndex}
                                                initial={{ y: 100, opacity: 0 }}
                                                animate={{ y: 0, opacity: 1 }}
                                                exit={{ y: -100, opacity: 0 }}
                                                transition={{ duration: 0.1 }}
                                                className="absolute inset-0"
                                            >
                                                <Image 
                                                    src={genericTeams.filter(s => s.id !== selectedUserTeam?.id)[rouletteIndex % (genericTeams.length - 1 || 1)]?.logoUrl || ''} 
                                                    alt="" 
                                                    fill 
                                                    className="object-cover" 
                                                />
                                            </motion.div>
                                        </AnimatePresence>
                                        {finalRival && (
                                            <motion.div initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="absolute inset-0 z-10 bg-black/40 backdrop-blur-sm flex items-center justify-center">
                                                <Star className="text-yellow-400 h-16 w-16 fill-yellow-400" />
                                            </motion.div>
                                        )}
                                    </div>
                                    <h3 className="text-xl font-black uppercase text-white">
                                        {finalRival ? finalRival.name : "???"}
                                    </h3>
                                </div>
                            </div>
                            
                            <div className="flex flex-col items-center gap-4">
                                <p className="text-white/40 uppercase font-bold tracking-[0.3em] animate-pulse">
                                    {isCreating ? "Entrando a la Arena..." : "Preparando Desafío..."}
                                </p>
                                {isCreating && <Loader2 className="animate-spin h-8 w-8 text-accent" />}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {!isSpinning && (
                    <div className="flex flex-col md:flex-row justify-between items-center gap-6 border-t border-white/5 pt-12">
                        <ImpactButton onClick={() => router.back()} icon={ArrowLeft}>{t('common.back_prev')}</ImpactButton>
                        <div className="flex items-center gap-4 bg-black/40 px-6 py-3 rounded-full border border-white/10">
                            <Ghost className="h-5 w-5 text-cyan-400" />
                            <span className="text-xs font-bold text-white/60 uppercase tracking-widest">{t('game.vs_random')}</span>
                        </div>
                        <ImpactButton href="/dashboard" icon={Home}>{t('common.main_menu')}</ImpactButton>
                    </div>
                )}
            </div>
        </MainLayout>
    );
}
