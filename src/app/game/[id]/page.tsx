
'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { PlayerCard } from '@/components/player-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { ValorQueen, StatCategory, GameSession, PlayerState, GameRoundBattle, Team, UserProfile, BattleParticipant, JugadoraGameStats, GameLengthMode, PlayerStrategy, GameStrategyStyle, ValorQueenStats, InGameJugadoraStats, BattleMode, TeamCategory } from '@/lib/types';
import { statCategories, physicalCategories, aestheticCategories, subStatBattleOptions, calculateEnergy, getStatScore, statCategoryNames, calculateOverallScore, calculateTeamCategory } from '@/lib/types';
import { CheckCircle, Loader2, Swords, Shield, Star, Users, Copy, HelpCircle, User, TimerOff, XCircle, Zap, Crosshair, Target, Save, ArrowLeft, Home, ChevronDown, Timer, Cpu, RotateCcw, Medal, TrendingUp, TrendingDown, BarChart2 } from 'lucide-react';
import { StatIcon, SuperLeagueLogo } from '@/components/icons';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useDoc, useFirebase, useUser, updateDocumentNonBlocking, useMemoFirebase, useCollection, setDocumentNonBlocking } from '@/firebase';
import { doc, arrayUnion, collection, getDocs, arrayRemove, deleteField, writeBatch, query, where } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from '@/components/ui/label';
import { GameStatsDashboard } from '@/components/game-stats-dashboard';
import { IntermissionScreen } from '@/components/intermission-screen';
import { Progress } from '@/components/ui/progress';
import { getFlag } from '@/lib/countries';
import { useSound } from '@/context/sound-context';
import { useTranslation } from '@/context/translation-context';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ImpactButton } from '@/components/impact-button';
import { SmallAnalogClock } from '@/components/small-analog-clock';

const statColors: Record<string, string> = {
    'muscleTone': "#ef4444",
    'glutes': "#ec4899",
    'piernas': "#a855f7",
    'bustGeneral': "#3b82f6",
    'extremeCurves': "#22c55e",
    'face': "#eab308",
    'bustSize': "#f97316",
    'femininity': "#06b6d4",
    'height': "#94a3b8"
};

function CoinShower({ count = 25 }: { count?: number }) {
  const [particles, setParticles] = useState<any[]>([]);

  useEffect(() => {
    const newParticles = Array.from({ length: count }).map((_, i) => ({
      id: i,
      x: (Math.random() - 0.5) * 800,
      y: -Math.random() * 600 - 100,
      rotX: Math.random() * 1080,
      rotY: Math.random() * 1080,
      delay: Math.random() * 0.5,
    }));
    setParticles(newParticles);
  }, [count]);

  if (particles.length === 0) return null;

  return (
    <div className="absolute inset-0 z-[150] pointer-events-none overflow-visible">
      {particles.map((p) => (
        <div
          key={p.id}
          className="coin-particle"
          style={{
            '--x': `${p.x}px`,
            '--y': `${p.y}px`,
            '--rotX': `${p.rotX}deg`,
            '--rotY': `${p.rotY}deg`,
            animationDelay: `${p.delay}s`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

function BattleStatCoin({ value, side, revealed, isMarked }: { value: number; side: 'left' | 'right'; revealed: boolean; isMarked?: boolean }) {
  if (!revealed) return (
      <div className="w-16 h-16 md:w-32 md:h-32 flex items-center justify-center mx-auto opacity-10">
          <div className="w-full h-full rounded-full border-4 border-dashed border-white/20" />
      </div>
  );

  return (
    <motion.div
      initial={{ 
        x: side === 'left' ? -400 : 400, 
        rotateY: side === 'left' ? -1080 : 1080,
        opacity: 0,
        scale: 0.2
      }}
      animate={{ 
        x: 0, 
        rotateY: 0,
        opacity: 1,
        scale: 1 
      }}
      transition={{ 
        type: "spring", 
        stiffness: 100, 
        damping: 15,
        delay: 0.15
      }}
      className="relative w-16 h-16 md:w-28 md:h-28 flex items-center justify-center mx-auto"
    >
        <div className={cn(
            "absolute inset-0 rounded-full border-2 md:border-4 shadow-2xl transition-colors duration-500",
            isMarked ? "bg-red-600 border-red-300 shadow-[0_0_40px_rgba(220,38,38,0.8)]" : "bg-yellow-500 border-yellow-200 shadow-[0_0_40px_rgba(234,179,8,0.8)]"
        )} />
        <div className="absolute inset-1 md:inset-2 rounded-full border border-white/20 border-dashed animate-[spin_10s_linear_infinite]" />
        
        <motion.div 
            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className={cn("absolute inset-0 rounded-full blur-xl", isMarked ? "bg-red-500/40" : "bg-yellow-400/40")}
        />

        <div className="flex flex-col items-center justify-center relative z-10">
            <span className={cn(
                "text-2xl md:text-5xl font-black drop-shadow-md tabular-nums leading-none",
                isMarked ? "text-white" : "text-black"
            )}>
                {value}
            </span>
            {isMarked && (
                <span className="text-[6px] md:text-[8px] font-black uppercase tracking-tighter text-white/90">Penalización</span>
            )}
        </div>
        
        {isMarked && (
            <motion.div 
                initial={{ scale: 0 }} 
                animate={{ scale: 1 }} 
                className="absolute -top-2 -right-2 bg-red-600 text-white text-[6px] md:text-[9px] font-black px-2 py-0.5 rounded-full border border-white shadow-lg animate-bounce z-20"
            >
                MARKED
            </motion.div>
        )}
    </motion.div>
  );
}

function RouletteWheel({ selectedCategory }: { selectedCategory: string }) {
    const { t } = useTranslation();
    const categories = statCategories;
    const anglePerSegment = 360 / categories.length;
    const selectedIndex = categories.indexOf(selectedCategory as any);
    
    const colors = [
        "#ef4444", "#ec4899", "#a855f7", "#3b82f6", "#22c55e", "#eab308", "#f97316", "#06b6d4", "#94a3b8"
    ];
    
    const stopRotation = (360 * 6) - (selectedIndex * anglePerSegment + anglePerSegment / 2);

    return (
        <motion.div 
            className="relative w-40 h-40 md:w-56 md:h-56 flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
        >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-4 z-50">
                <motion.div 
                    animate={{ y: [0, 3, 0] }}
                    transition={{ repeat: Infinity, duration: 0.8 }}
                    className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[20px] border-t-white drop-shadow-[0_0_10px_rgba(255,255,255,1)]"
                />
            </div>

            <motion.div 
                className="w-full h-full rounded-full border-[6px] md:border-[8px] border-neutral-800 overflow-hidden relative shadow-[0_0_50px_rgba(0,0,0,0.9),inset_0_0_25px_rgba(0,0,0,0.8)] bg-black"
                animate={{ rotate: stopRotation }}
                transition={{ duration: 4, ease: [0.15, 0, 0.1, 1] }}
            >
                <div 
                    className="absolute inset-0"
                    style={{ 
                        background: `conic-gradient(${categories.map((_, i) => `${colors[i]} ${i * anglePerSegment}deg ${(i + 1) * anglePerSegment}deg`).join(', ')})` 
                    }}
                />

                {categories.map((cat, i) => (
                    <div 
                        key={cat}
                        className="absolute top-1/2 left-1/2 w-full h-full flex items-start justify-center origin-center"
                        style={{ transform: `translate(-50%, -50%) rotate(${i * anglePerSegment + anglePerSegment / 2}deg)` }}
                    >
                        <span 
                            className="mt-4 text-[7px] md:text-[8px] font-black text-white uppercase tracking-tighter leading-none select-none text-center"
                            style={{ 
                                textShadow: '2px 2px 2px rgba(0,0,0,1), -1px -1px 0 rgba(0,0,0,0.5)',
                                filter: 'drop-shadow(0 0 2px rgba(255,255,255,0.3))'
                            }}
                        >
                            {t(`stats.${cat}`).split(' ')[0]}
                        </span>
                    </div>
                ))}
            </motion.div>
            
            <div className="absolute inset-0 flex items-center justify-center z-40">
                <div className="w-14 h-16 md:w-18 md:h-20 rounded-full bg-gradient-to-br from-neutral-600 via-neutral-900 to-black border-[3px] border-white/30 shadow-2xl flex flex-col items-center justify-center backdrop-blur-md">
                    <span className="text-[7px] md:text-[9px] font-black text-accent tracking-[0.2em] mb-1 drop-shadow-md">
                        {t('stats.type').toUpperCase()}
                    </span>
                    <div className="h-[1px] w-8 bg-gradient-to-r from-transparent via-white/40 to-transparent mb-1" />
                    <StatIcon category={selectedCategory as any} className="h-5 w-5 md:h-7 md:w-7 text-white animate-pulse" />
                </div>
            </div>
        </motion.div>
    );
}

export default function GamePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const { playBattleSFX, playSound, playCoinSFX, playJokerSFX, playAnnouncerVoice, playBattleStartVoice, playRouletteSpin, playWindSFX, startMusic, stopMusic } = useSound();
  const { t } = useTranslation();

  const gameRef = useMemoFirebase(() => {
    if (!firestore || !id) return null;
    return doc(firestore, 'game_sessions', id);
  }, [firestore, id]);

  const { data: gameSession, isLoading: isGameLoading } = useDoc<GameSession>(gameRef);

  const allPlayersRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'jugadoras_rookies');
  }, [firestore]);
  const { data: allPlayers, isLoading: arePlayersLoading } = useCollection<ValorQueen>(allPlayersRef);

  const [selectedStarters, setSelectedStarters] = useState<ValorQueen[]>([]);
  const [selectedJokerId, setSelectedJokerId] = useState<string | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [selectedStyle, setSelectedStyle] = useState<GameStrategyStyle>('neutral');
  const [selectedPreferredCategories, setSelectedPreferredCategories] = useState<string[]>([]);
  const [isJoining, setIsJoining] = useState(false);
  const [isStartingGame, setIsStartingGame] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [selectedDoubleMarkRivals, setSelectedDoubleMarkRivals] = useState<string[]>([]);
  const [isSavingStats, setIsSavingStats] = useState(false);

  const isSettingUpRound = useRef(false);
  const lastSetupRound = useRef<number>(-1);
  const lastResolvedRound = useRef<number>(-1);
  const lastRoundIncremented = useRef<number>(-1);
  const lastJokerUserRef = useRef<string | null>(null);

  const callbackStateRef = useRef({ gameSession, user, allPlayers });

    const userProfileRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'user_profiles', user.uid);
    }, [firestore, user]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);
    
    const userTeamsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return collection(firestore, 'user_profiles', user.uid, 'teams');
    }, [firestore, user]);
    const { data: userTeams, isLoading: areUserTeamsLoading } = useCollection<Team>(userTeamsQuery);

  const isHost = useMemo(() => user?.uid === gameSession?.hostUserProfileId, [user, gameSession]);
  const me = useMemo(() => user && gameSession?.playerStates?.[user.uid], [user, gameSession]);
  
  const myTeam = useMemo(() => {
      if (!me?.team || !allPlayers) return [];
      return me.team.map(playerId => allPlayers.find(p => p.id === playerId)).filter(Boolean) as ValorQueen[];
  }, [me, allPlayers]);

  const rivalPlayers = useMemo(() => {
      if (!gameSession || !user || !allPlayers) return [];
      const rivals = gameSession.playerProfileIds.filter(pid => pid !== user.uid);
      const allRivalCardIds = rivals.flatMap(pid => gameSession.playerStates[pid]?.team || []);
      return allPlayers.filter(p => allRivalCardIds.includes(p.id));
  }, [gameSession, user, allPlayers]);
  
  const gameStatsForUser = useMemo(() => {
    if (!gameSession?.gameStats || !user) return null;
    return gameSession.gameStats[user.uid];
  }, [gameSession, user]);

  const allPlayersReadyForBattle = useMemo(() => {
      if (!gameSession?.playerStates || gameSession.playerProfileIds.length < gameSession.minPlayers) return false;
      return gameSession.playerProfileIds.every(pid => gameSession.playerStates?.[pid]?.isReady);
  }, [gameSession]);

  const getBattleStatValueLocal = (stats: ValorQueenStats, statKey: string): number => {
    const getStatScoreLocal = (stat: any): number => {
        if (typeof stat === 'number') return stat;
        if (stat && typeof stat === 'object') return Object.values(stat).reduce((acc: any, val: any) => acc + (val || 0), 0);
        return 0;
    };
    
    const category = statKey.split('.')[0];
    let baseValue = 0;

    if (statKey.includes('.')) {
        const [, subCategory] = statKey.split('.');
        const statGroup = stats[category as keyof ValorQueenStats];
        if (statGroup && typeof statGroup === 'object' && subCategory in statGroup) {
            baseValue = (statGroup as Record<string, number>)[subCategory];
        }
    } else {
        const statValue = stats[statKey as keyof ValorQueenStats];
        if (typeof statValue === 'number') baseValue = statValue;
        else if (typeof statValue === 'object' && statValue !== null) baseValue = getStatScoreLocal(statValue);
    }

    return baseValue;
  };

  const getBattleStatNameLocal = useCallback((statKey: string): string => {
    if (statKey.includes('.')) {
        const [category, subCategory] = statKey.split('.');
        const catName = t(`stats.${category}`);
        return `${catName}: ${subCategory}`;
    }
    return t(`stats.${statKey}`);
  }, [t]);


    useEffect(() => {
      callbackStateRef.current = { gameSession, user, allPlayers };
    }, [gameSession, user, allPlayers]);

    useEffect(() => {
        if (gameSession?.isSimpleGame && isHost && gameSession.status === 'strategy' && gameRef && allPlayers) {
            const machine = gameSession.playerStates['machine-ai'];
            if (machine && !machine.isReady) {
                const timer = setTimeout(() => {
                    const poolIds = machine.team;
                    const poolData = poolIds.map(id => {
                        const p = allPlayers.find(pl => pl.id === id);
                        const inGame = gameSession.inGamePlayerStats?.[id];
                        return { 
                            id, 
                            overall: p ? calculateOverallScore(inGame?.currentStats || p.stats) : 0,
                            energy: inGame?.currentEnergy || 0 
                        };
                    });

                    const sorted = [...poolData].sort((a, b) => {
                        if (a.energy < 20 && b.energy >= 20) return 1;
                        if (b.energy < 20 && a.energy >= 20) return -1;
                        return b.overall - a.overall;
                    });

                    const starters = sorted.slice(0, 5).map(s => s.id);
                    const joker = sorted[5]?.id || sorted[9].id;
                    
                    const styles: GameStrategyStyle[] = ['neutral', 'physical', 'aesthetic'];
                    const chosenStyle = styles[Math.floor(Math.random() * styles.length)];
                    const prefs = chosenStyle === 'physical' ? physicalCategories.slice(0, 2) : chosenStyle === 'aesthetic' ? aestheticCategories.slice(0, 2) : [];
                    
                    const userState = gameSession.playerStates[user?.uid || ''];
                    const userStarters = userState?.starters || [];
                    const userRoster = userStarters.map(id => allPlayers.find(p => p.id === id)).filter(Boolean);
                    const topRivals = userRoster.sort((a,b) => calculateOverallScore(b!.stats) - calculateOverallScore(a!.stats)).slice(0, 2).map(r => r!.id);

                    updateDocumentNonBlocking(gameRef, {
                        'playerStates.machine-ai.starters': starters,
                        'playerStates.machine-ai.jokerId': joker,
                        'playerStates.machine-ai.strategy.style': chosenStyle,
                        'playerStates.machine-ai.strategy.preferredCategories': prefs,
                        'playerStates.machine-ai.strategy.doubleMarking': topRivals,
                        'playerStates.machine-ai.isReady': true
                    });
                }, 2000); 
                return () => clearTimeout(timer);
            }
        }
    }, [gameSession?.status, gameSession?.isSimpleGame, isHost, gameRef, allPlayers, user?.uid]);

    useEffect(() => {
        if (gameSession?.isSimpleGame && isHost && gameSession.status === 'battle' && gameRef && gameSession.currentBattle && !gameSession.currentBattle.jokerUser && !gameSession.currentBattleResultRevealed) {
            const machineState = gameSession.playerStates['machine-ai'];
            if (machineState.jokersRemaining > 0) {
                const myPart = gameSession.currentBattle.participants.find(p => p.userProfileId === 'machine-ai');
                const rivalPart = gameSession.currentBattle.participants.find(p => p.userProfileId !== 'machine-ai');
                
                const isUnderdog = rivalPart && myPart && (rivalPart.statValue > myPart.statValue);
                if (isUnderdog) {
                    const timer = setTimeout(() => {
                        handleUseJokerAI();
                    }, 1200);
                    return () => clearTimeout(timer);
                }
            }
        }
    }, [gameSession?.status, gameSession?.currentBattle?.roundNumber, gameSession?.currentBattleResultRevealed]);

    const handleUseJokerAI = () => {
        if (!gameRef || !gameSession || !gameSession.currentBattle || !allPlayers) return;
        const machine = gameSession.playerStates['machine-ai'];
        const jokerJugadora = allPlayers.find(jp => jp.id === machine.jokerId);
        if (!jokerJugadora || !gameSession.inGamePlayerStats) return;

        const currentBattle = gameSession.currentBattle;
        const statKey = currentBattle.statCategorySelected;
        const jugData = gameSession.inGamePlayerStats[jokerJugadora.id];

        const newParticipants = currentBattle.participants.map(p => {
            if (p.userProfileId === 'machine-ai') {
                return {
                    ...p,
                    initialJugadoraId: p.jugadoraId,
                    jugadoraId: jokerJugadora.id,
                    jugadoraName: jokerJugadora.name,
                    statValue: getBattleStatValueLocal(jugData.currentStats, statKey)
                };
            }
            return p;
        });

        updateDocumentNonBlocking(gameRef, {
            currentBattle: { ...currentBattle, participants: newParticipants, jokerUser: 'machine-ai' },
            'playerStates.machine-ai.jokersRemaining': machine.jokersRemaining - 1
        });
    };

    useEffect(() => {
      if (gameSession?.status === 'strategy' && me && allPlayers) {
        if (me.starters.length > 0 && (selectedStarters.length === 0 || selectedStarters.some(s => !me.starters.includes(s.id)))) {
          const recoveredStarters = me.starters.map(id => allPlayers.find(p => p.id === id)).filter(Boolean) as ValorQueen[];
          setSelectedStarters(recoveredStarters);
        }
        if (me.jokerId && selectedJokerId !== me.jokerId) setSelectedJokerId(me.jokerId);
        if (me.strategy?.style && selectedStyle !== me.strategy.style) setSelectedStyle(me.strategy.style);
        if (me.strategy?.preferredCategories && selectedPreferredCategories.length === 0) setSelectedPreferredCategories(me.strategy.preferredCategories);
        if (me.strategy?.doubleMarking && selectedDoubleMarkRivals.length === 0) setSelectedDoubleMarkRivals(me.strategy.doubleMarking || []);
      }
    }, [gameSession?.status, me, allPlayers]);

    useEffect(() => {
      if (!gameSession?.status) return;
      switch (gameSession.status) {
        case 'strategy': startMusic('strategy'); break;
        case 'battle': startMusic('battle'); break;
        case 'waiting': case 'completed': case 'cancelled': startMusic('ambient'); break;
        default: stopMusic();
      }
    }, [gameSession?.status, startMusic, stopMusic]);

    useEffect(() => {
      const currentJokerUser = gameSession?.currentBattle?.jokerUser;
      if (currentJokerUser && currentJokerUser !== lastJokerUserRef.current) {
        playJokerSFX();
        playWindSFX();
        playAnnouncerVoice("SUPER JOKER!", true);
      }
      lastJokerUserRef.current = currentJokerUser || null;
    }, [gameSession?.currentBattle?.jokerUser, playJokerSFX, playWindSFX, playAnnouncerVoice]);

    useEffect(() => {
        const revealed = !!gameSession?.currentBattleResultRevealed;
        const battle = gameSession?.currentBattle;
        const myId = user?.uid;

        if (revealed && battle && myId && lastResolvedRound.current !== battle.roundNumber) {
            lastResolvedRound.current = battle.roundNumber;
            setTimeout(() => { playCoinSFX(); }, 300);
            const isTie = battle.winners.length === battle.participants.length && battle.winners.every(w => w.pointsAwarded === 0);
            const myWinEntry = battle.winners.find(w => w.userProfileId === myId && w.pointsAwarded > 0);
            if (isTie) {
                playBattleSFX('draw');
                playAnnouncerVoice("A perfect match. Equal beauty, equal power.", false);
            } else if (!!myWinEntry) {
                const myParticipant = battle.participants.find(p => p.userProfileId === myId);
                const otherStats = battle.participants.filter(p => p.userProfileId !== myId).map(p => Math.max(p.statValue, p.supportStatValue || 0));
                const nextBest = otherStats.length > 0 ? Math.max(...otherStats) : 0;
                const myBestStat = Math.max(myParticipant?.statValue || 0, myParticipant?.supportStatValue || 0);
                const diff = myBestStat - nextBest;
                if (diff >= 4) playAnnouncerVoice("Unstoppable force! Total domination!", true);
                else if (diff >= 2) playAnnouncerVoice("Great Victory!", false);
                else playAnnouncerVoice("Victory!", false);
                const pts = myWinEntry?.pointsAwarded || 0;
                for (let i = 0; i < pts; i++) { setTimeout(() => { playCoinSFX(); }, i * 100 + 800); }
            } else {
                playAnnouncerVoice("Defeat!", false);
            }
        }
    }, [gameSession?.currentBattleResultRevealed, gameSession?.currentBattle, playBattleSFX, playCoinSFX, playAnnouncerVoice, user?.uid]);

    useEffect(() => {
        if (gameSession?.status === 'battle' && gameSession.currentBattle && !gameSession.currentBattleResultRevealed) {
            playRouletteSpin();
            playBattleStartVoice();
        }
    }, [gameSession?.status, gameSession?.currentBattle?.roundNumber, gameSession?.currentBattleResultRevealed, playRouletteSpin, playBattleStartVoice]);

    // Heartbeat Effect to ensure Strategy View is fresh
    useEffect(() => {
        if (gameSession?.status === 'strategy' && gameRef) {
            const interval = setInterval(() => {
                // This triggers a subtle local re-render to keep the logic fresh
                // but real-time data comes from useDoc/onSnapshot
            }, 3000);
            return () => clearInterval(interval);
        }
    }, [gameSession?.status, gameRef]);

    const resolveBattleRound = useCallback(() => {
        const { gameSession: session, allPlayers } = callbackStateRef.current;
        if (!session || !session.currentBattle || !gameRef) return;
        const { currentBattle, playerStates, inGamePlayerStats, gameStats } = session;
        const { participants } = currentBattle;
        const newPlayerStates = JSON.parse(JSON.stringify(playerStates));
        const newInGamePlayerStats = JSON.parse(JSON.stringify(inGamePlayerStats || {}));
        const newGameStats = JSON.parse(JSON.stringify(gameStats || {}));
        const newParticipants = JSON.parse(JSON.stringify(participants));
        const battleWinners: { userProfileId: string; pointsAwarded: number }[] = [];
        const statKey = currentBattle.statCategorySelected;

        const updateJugadoraStats = (userId: string, jId: string, won: number, lost: number) => {
            if (!newGameStats[userId]) newGameStats[userId] = {};
            if (!newGameStats[userId][jId]) newGameStats[userId][jId] = { pointsWon: 0, pointsLost: 0, pointsByCat: {} };
            newGameStats[userId][jId].pointsWon += won;
            newGameStats[userId][jId].pointsLost += lost;
            if (!newGameStats[userId][jId].pointsByCat[statKey]) newGameStats[userId][jId].pointsByCat[statKey] = 0;
            newGameStats[userId][jId].pointsByCat[statKey] += (won - lost);
        };

        const updateFatiga = (jId: string, amount: number) => {
            if (newInGamePlayerStats[jId]) newInGamePlayerStats[jId].currentEnergy = Math.max(0, newInGamePlayerStats[jId].currentEnergy + amount);
        };

        const p1 = newParticipants[0];
        const p2 = newParticipants[1];
        if (!p1 || !p2) return;

        const isDoubleMark = p1.isDoubleMarked || p2.isDoubleMarked;
        if (isDoubleMark) {
            const b1 = p1.isDoubleMarked ? p1 : p2;
            const a = b1 === p1 ? p2 : p1;
            const b2Id = b1.supportJugadoraId!;
            const b2Val = Number(b1.supportStatValue!);
            const aOrigVal = Number(a.statValue);
            const b1OrigVal = Number(b1.statValue);
            const diff1 = aOrigVal - b1OrigVal;
            if (diff1 > 0) {
                const adjustedAVal = aOrigVal - 1;
                const diff2 = adjustedAVal - b2Val;
                const b2Card = allPlayers?.find(p => p.id === b2Id);
                const b1OrigId = b1.jugadoraId;
                b1.jugadoraId = b2Id; b1.jugadoraName = b2Card?.name || "Refuerzo";
                b1.statValue = b2Val; b1.initialJugadoraId = b1OrigId; a.statValue = adjustedAVal;
                if (diff2 > 0) {
                    const totalPoints = diff1 + diff2;
                    newPlayerStates[a.userProfileId].score += totalPoints;
                    battleWinners.push({ userProfileId: a.userProfileId, pointsAwarded: totalPoints });
                    battleWinners.push({ userProfileId: b1.userProfileId, pointsAwarded: 0 });
                    updateJugadoraStats(a.userProfileId, a.jugadoraId, totalPoints, 0);
                    updateJugadoraStats(b1.userProfileId, b1OrigId, 0, diff1);
                    updateJugadoraStats(b1.userProfileId, b2Id, 0, diff2);
                    if (!a.initialJugadoraId) updateFatiga(a.jugadoraId, 0);
                    if (!b1.initialJugadoraId) updateFatiga(b1OrigId, -10); updateFatiga(b2Id, -10);
                } else if (diff2 === 0) {
                    battleWinners.push({ userProfileId: a.userProfileId, pointsAwarded: 0 });
                    battleWinners.push({ userProfileId: b1.userProfileId, pointsAwarded: 0 });
                    if (!a.initialJugadoraId) updateFatiga(a.jugadoraId, -5);
                    if (!b1.initialJugadoraId) updateFatiga(b1OrigId, -10); updateFatiga(b2Id, -5);
                } else {
                    const winDiff = Math.abs(diff2);
                    newPlayerStates[b1.userProfileId].score += winDiff;
                    battleWinners.push({ userProfileId: b1.userProfileId, pointsAwarded: winDiff });
                    battleWinners.push({ userProfileId: a.userProfileId, pointsAwarded: 0 });
                    updateJugadoraStats(b1.userProfileId, b2Id, winDiff, 0);
                    updateJugadoraStats(a.userProfileId, a.jugadoraId, 0, winDiff);
                    if (!a.initialJugadoraId) updateFatiga(a.jugadoraId, -10);
                    if (!b1.initialJugadoraId) updateFatiga(b1OrigId, -10); updateFatiga(b2Id, 0);
                }
            } else if (diff1 === 0) {
                battleWinners.push({ userProfileId: a.userProfileId, pointsAwarded: 0 });
                battleWinners.push({ userProfileId: b1.userProfileId, pointsAwarded: 0 });
                if (!a.initialJugadoraId) updateFatiga(a.jugadoraId, -5);
                if (!b1.initialJugadoraId) updateFatiga(b1.jugadoraId, -5);
            } else {
                const winDiff = Math.abs(diff1);
                newPlayerStates[b1.userProfileId].score += winDiff;
                battleWinners.push({ userProfileId: b1.userProfileId, pointsAwarded: winDiff });
                battleWinners.push({ userProfileId: a.userProfileId, pointsAwarded: 0 });
                updateJugadoraStats(b1.userProfileId, b1.jugadoraId, winDiff, 0);
                updateJugadoraStats(a.userProfileId, a.jugadoraId, 0, winDiff);
                if (!b1.initialJugadoraId) updateFatiga(b1.jugadoraId, 0);
                if (!a.initialJugadoraId) updateFatiga(a.jugadoraId, -10);
            }
        } else {
            const diff = Number(p1.statValue) - Number(p2.statValue);
            if (diff > 0) {
                newPlayerStates[p1.userProfileId].score += diff;
                battleWinners.push({ userProfileId: p1.userProfileId, pointsAwarded: diff });
                battleWinners.push({ userProfileId: p2.userProfileId, pointsAwarded: 0 });
                updateJugadoraStats(p1.userProfileId, p1.jugadoraId, diff, 0);
                updateJugadoraStats(p2.userProfileId, p2.jugadoraId, 0, diff);
                if (!p1.initialJugadoraId) updateFatiga(p1.jugadoraId, 0);
                if (!p2.initialJugadoraId) updateFatiga(p2.jugadoraId, -10);
            } else if (diff < 0) {
                const winDiff = Math.abs(diff);
                newPlayerStates[p2.userProfileId].score += winDiff;
                battleWinners.push({ userProfileId: p2.userProfileId, pointsAwarded: winDiff });
                battleWinners.push({ userProfileId: p1.userProfileId, pointsAwarded: 0 });
                updateJugadoraStats(p2.userProfileId, p2.jugadoraId, winDiff, 0);
                updateJugadoraStats(p1.userProfileId, p1.jugadoraId, 0, winDiff);
                if (!p2.initialJugadoraId) updateFatiga(p2.jugadoraId, 0);
                if (!p1.initialJugadoraId) updateFatiga(p1.jugadoraId, -10);
            } else {
                battleWinners.push({ userProfileId: p1.userProfileId, pointsAwarded: 0 });
                battleWinners.push({ userProfileId: p2.userProfileId, pointsAwarded: 0 });
                if (!p1.initialJugadoraId) updateFatiga(p1.jugadoraId, -5);
                if (!p2.initialJugadoraId) updateFatiga(p2.jugadoraId, -5);
            }
        }

        Object.keys(newInGamePlayerStats).forEach(jId => {
            const jug = newInGamePlayerStats[jId];
            if (jug.currentEnergy <= 0) {
                const stats = jug.currentStats;
                const applyPenalty = (val: any) => {
                    if (typeof val === 'number') return Math.max(1, val - 1);
                    if (typeof val === 'object' && val !== null) {
                        const newVal: any = { ...val };
                        Object.keys(newVal).forEach(k => { newVal[k] = Math.max(1, newVal[k] - 1); });
                        return newVal;
                    }
                    return val;
                };
                jug.currentStats = {
                    piernas: applyPenalty(stats.piernas), glutes: applyPenalty(stats.glutes),
                    muscleTone: applyPenalty(stats.muscleTone), bustGeneral: applyPenalty(stats.bustGeneral),
                    extremeCurves: applyPenalty(stats.extremeCurves), face: applyPenalty(stats.face),
                    height: applyPenalty(stats.height), bustSize: applyPenalty(stats.bustSize),
                    femininity: applyPenalty(stats.femininity),
                };
                jug.currentEnergy = jug.initialEnergy;
            }
        });

        updateDocumentNonBlocking(gameRef, {
            'currentBattle.winners': battleWinners,
            'currentBattle.participants': newParticipants,
            playerStates: newPlayerStates, inGamePlayerStats: newInGamePlayerStats,
            gameStats: newGameStats, currentBattleResultRevealed: true,
        });
    }, [gameRef]);
    
    const setupBattleRound = useCallback((roundNumber: number) => {
        const { gameSession: session, allPlayers: currentAllPlayers } = callbackStateRef.current;
        if (!session || !currentAllPlayers || !gameRef || !session.inGamePlayerStats) return;
        let pool: { key: string, originId: string | null }[] = statCategories.map(cat => ({ key: cat, originId: null }));
        Object.entries(session.playerStates).forEach(([pid, ps]) => {
            if (ps.strategy?.preferredCategories) {
                ps.strategy.preferredCategories.forEach(cat => { if (statCategories.includes(cat as any)) pool.push({ key: cat, originId: pid }); });
            }
        });
        const selectedItem = pool[Math.floor(Math.random() * pool.length)];
        const battleStatKey = selectedItem.key;
        const strategicTeamId = selectedItem.originId;
        const participants: BattleParticipant[] = session.playerProfileIds.map(playerId => {
            const playerState = session.playerStates[playerId];
            if (!playerState || playerState.starters.length === 0) return null;
            const jugadoraId = playerState.starters[Math.floor(Math.random() * playerState.starters.length)];
            const jugadora = currentAllPlayers.find(p => p.id === jugadoraId);
            if (!jugadora) return null;
            const jugadoraInGameData = session.inGamePlayerStats?.[jugadora.id];
            return { userProfileId: playerId, username: playerState.username, jugadoraId: jugadora.id, jugadoraName: jugadora.name, statValue: getBattleStatValueLocal(jugadoraInGameData!.currentStats, battleStatKey) };
        }).filter((p): p is BattleParticipant => p !== null);
        participants.forEach(p => {
            const playerState = session.playerStates[p.userProfileId];
            const rivals = session.playerProfileIds.filter(id => id !== p.userProfileId);
            rivals.forEach(rivalId => {
                const rivalPart = participants.find(part => part.userProfileId === rivalId);
                if (rivalPart && playerState.strategy?.doubleMarking?.includes(rivalPart.jugadoraId)) {
                    if (rivalPart.statValue >= p.statValue) {
                        const availableSupport = playerState.team.filter(id => id !== p.jugadoraId);
                        const randomSupportId = availableSupport[Math.floor(Math.random() * availableSupport.length)];
                        const supportJugData = session.inGamePlayerStats?.[randomSupportId];
                        if (supportJugData) { p.supportJugadoraId = randomSupportId; p.supportStatValue = getBattleStatValueLocal(supportJugData.currentStats, battleStatKey); p.isDoubleMarked = true; }
                    }
                }
            });
        });
        const battle: GameRoundBattle = { gameSessionId: id, roundNumber, statCategorySelected: battleStatKey, participants, winners: [], battleTimestamp: new Date().toISOString(), jokerUser: null, strategicTeamId };
        updateDocumentNonBlocking(gameRef, { currentBattle: battle, currentBattleResultRevealed: false });
    }, [gameRef, id]);

    useEffect(() => {
        if (!isHost || !gameSession || !gameRef) return;
        const heartbeatInterval = setInterval(() => {
            const { status, playerProfileIds, playerStates, intermissionUntil, isQuarterSummary } = gameSession;
            if (status === 'strategy') {
                const allReady = playerProfileIds.every(pid => playerStates[pid]?.isReady);
                if (intermissionUntil) {
                    const remaining = new Date(intermissionUntil).getTime() - Date.now();
                    if (remaining <= 0 || allReady) {
                        if (isQuarterSummary) {
                            updateDocumentNonBlocking(gameRef, { intermissionUntil: new Date(Date.now() + (gameSession.intermissionDuration || 45) * 1000).toISOString(), isQuarterSummary: false });
                        } else {
                            const updates: any = { status: 'battle', intermissionUntil: deleteField(), currentBattle: null };
                            playerProfileIds.forEach(pid => { if (!playerStates[pid]?.isReady) updates[`playerStates.${pid}.isReady`] = true; });
                            updateDocumentNonBlocking(gameRef, updates);
                        }
                    }
                } else if (allReady) updateDocumentNonBlocking(gameRef, { status: 'battle', currentBattle: null });
            }
        }, 1000);
        return () => clearInterval(heartbeatInterval);
    }, [gameSession, isHost, gameRef]);

    useEffect(() => {
        if (!isHost || !gameSession || !gameRef) return;
        const { status, currentRound, numberOfRounds, roundsPerQuarter, playerProfileIds, currentBattle, currentBattleResultRevealed, playerStates, overtimeEnabled, isSimpleGame } = gameSession;
        if (status === 'battle') {
            if (currentBattleResultRevealed && currentBattle && currentBattle.winners && currentBattle.roundNumber === currentRound && lastRoundIncremented.current !== currentRound) {
                 const timer = setTimeout(() => {
                    if (currentRound >= numberOfRounds - 1) {
                        const scores = Object.values(playerStates).map(ps => ps.score);
                        const isTie = scores.length > 1 && scores.every(s => s === scores[0]);
                        if (isTie && (overtimeEnabled || isSimpleGame)) {
                            updateDocumentNonBlocking(gameRef, { numberOfRounds: numberOfRounds + 10, currentRound: currentRound + 1 });
                        } else {
                            updateDocumentNonBlocking(gameRef, { status: 'completed' });
                        }
                    } else {
                        lastRoundIncremented.current = currentRound;
                        updateDocumentNonBlocking(gameRef, { currentRound: currentRound + 1 });
                    }
                }, 4000); 
                return () => clearTimeout(timer);
            }
            const resolvedBattleIsForPreviousRound = currentBattle && currentBattle.winners && currentBattle.roundNumber === currentRound - 1;
            if (resolvedBattleIsForPreviousRound && lastSetupRound.current !== currentRound) {
                const isEndOfQuarter = currentRound > 0 && roundsPerQuarter > 0 && (currentRound % roundsPerQuarter === 0);
                if (isEndOfQuarter) {
                    lastSetupRound.current = currentRound;
                    const updates: { [key: string]: any } = { status: 'strategy', currentBattle: null, intermissionUntil: new Date(Date.now() + 10000).toISOString(), isQuarterSummary: true };
                    playerProfileIds.forEach(pid => { updates[`playerStates.${pid}.isReady`] = false; });
                    updateDocumentNonBlocking(gameRef, updates);
                    return;
                }
                if (!isSettingUpRound.current) { isSettingUpRound.current = true; lastSetupRound.current = currentRound; setupBattleRound(currentRound); }
                return;
            }
            if (!currentBattle && lastSetupRound.current !== currentRound) { if (!isSettingUpRound.current) { isSettingUpRound.current = true; lastSetupRound.current = currentRound; setupBattleRound(currentRound); } return; }
            if (currentBattle && (!currentBattle.winners || currentBattle.winners.length === 0)) {
                if (currentBattle.roundNumber === currentRound) {
                    isSettingUpRound.current = false; const duration = 5; setCountdown(duration);
                    const timer = setTimeout(() => resolveBattleRound(), duration * 1000);
                    return () => { clearTimeout(timer); setCountdown(null); };
                }
            }
        }
    }, [gameSession, isHost, gameRef, resolveBattleRound, setupBattleRound]);

  const copyCodeToClipboard = () => { if (gameSession?.sessionCode) { navigator.clipboard.writeText(gameSession.sessionCode); toast({ title: t('common.success'), description: t('game.code_copied') }); } }
  const handleStartGame = async () => {
    if(isHost && gameRef && allPlayers && gameSession) {
      setIsStartingGame(true);
      try {
          const updateData: any = { status: 'strategy' };
          if (!gameSession.inGamePlayerStats) {
              const initialInGameStats: { [jugadoraId: string]: InGameJugadoraStats } = {};
              const allTeamJugadoraIds = Object.values(gameSession.playerStates).flatMap(ps => ps.team);
              const uniqueJugadoraIds = [...new Set(allTeamJugadoraIds)];
              uniqueJugadoraIds.forEach(jugadoraId => {
                  const player = allPlayers.find(p => p.id === jugadoraId);
                  if (player) {
                      const energy = calculateEnergy(player.stats);
                      initialInGameStats[jugadoraId] = { initialStats: JSON.parse(JSON.stringify(player.stats)), currentStats: JSON.parse(JSON.stringify(player.stats)), initialEnergy: energy, currentEnergy: energy };
                  }
              });
              updateData.inGamePlayerStats = initialInGameStats;
          }
          await updateDocumentNonBlocking(gameRef, updateData);
      } catch (error: any) { toast({ variant: "destructive", title: t('common.error'), description: error.message }); } finally { setIsStartingGame(false); }
    }
  }
  const handleStartBattle = () => { if (isHost && gameRef && allPlayersReadyForBattle) updateDocumentNonBlocking(gameRef, { status: 'battle', currentBattle: null, intermissionUntil: deleteField() }); };
  const handleJoinGame = async () => {
    if (!gameRef || !user || !firestore || !selectedTeamId || !userProfile) { toast({ variant: 'destructive', title: t('common.error'), description: t('profile.my_teams') }); return; }
    if (gameSession && gameSession.playerProfileIds.includes(user.uid)) return;
    setIsJoining(true);
    try {
        const selectedTeam = userTeams?.find(t => t.id === selectedTeamId);
        const rosterSnapshot = await getDocs(collection(firestore, 'user_profiles', user.uid, 'teams', selectedTeamId, 'roster_entries'));
        const rosterEntries = rosterSnapshot.docs.map(doc => ({ id: doc.data().jugadoraId as string, isStarter: doc.data().isStarter as boolean, isJoker: doc.data().isJoker as boolean }));
        const teamRosterIds = rosterEntries.map(e => e.id);
        const savedStarters = rosterEntries.filter(e => e.isStarter).map(e => e.id).slice(0, 5);
        const savedJoker = rosterEntries.find(e => e.isJoker)?.id || (teamRosterIds.find(id => !savedStarters.includes(id)) || null);
        await updateDocumentNonBlocking(gameRef, {
            playerProfileIds: arrayUnion(user.uid),
            [`playerStates.${user.uid}`]: {
                score: 0, isReady: false, starters: savedStarters, team: teamRosterIds, teamId: selectedTeamId,
                teamLogoUrl: selectedTeam?.logoUrl, teamCategory: selectedTeam?.category || 'D',
                username: userProfile.username, countryCode: userProfile.countryCode || 'OT',
                strategy: { style: 'neutral', preferredCategories: [], comodines: {}, doubleMarking: [] }, 
                timeoutsRemaining: 2, jokerId: savedJoker, jokersRemaining: 4, jokerUsedInQuarter: false,
            }
        });
    } catch (error: any) { toast({ variant: 'destructive', title: t('common.error'), description: t('profile.my_teams') }); } finally { setIsJoining(false); }
  };
  const handleLeaveLobby = async () => {
    if (!gameRef || !user || !gameSession) return;
    if (isHost) await updateDocumentNonBlocking(gameRef, { status: 'cancelled' });
    else { const updates = { playerProfileIds: arrayRemove(user.uid), [`playerStates.${user.uid}`]: deleteField(), [`gameStats.${user.uid}`]: deleteField() }; await updateDocumentNonBlocking(gameRef, updates); }
    router.push('/dashboard');
  };
  const handleReadyForBattle = async () => {
      if (!user || !gameRef || !me) return;
      if (selectedStarters.length !== 5 || !selectedJokerId) { toast({ variant: 'destructive', title: t('common.error'), description: t('game.need_players') }); return; }
      updateDocumentNonBlocking(gameRef, { [`playerStates.${user.uid}.starters`]: selectedStarters.map(p => p.id), [`playerStates.${user.uid}.jokerId`]: selectedJokerId, [`playerStates.${user.uid}.isReady`] : true, [`playerStates.${user.uid}.strategy.style`]: selectedStyle, [`playerStates.${user.uid}.strategy.preferredCategories`]: selectedPreferredCategories.slice(0, 2), [`playerStates.${user.uid}.strategy.doubleMarking`]: selectedDoubleMarkRivals });
  };
  const handleUnready = () => { if (!user || !gameRef) return; updateDocumentNonBlocking(gameRef, { [`playerStates.${user.uid}.isReady`]: false }); };
  const handleUseJoker = () => {
        if (!user || !gameRef || !gameSession || !gameSession.currentBattle || !me || !allPlayers || !gameSession.inGamePlayerStats) return;
        if (me.jokersRemaining <= 0) { toast({ variant: "destructive", title: t('game.joker_used'), description: "No te quedan Super Jokers." }); return; }
        if (gameSession.currentBattle.jokerUser) { toast({ variant: "destructive", title: t('game.joker_blocked'), description: t('game.joker_blocked_desc') }); return; }
        const currentBattle = gameSession.currentBattle;
        const statKey = currentBattle.statCategorySelected;
        const jokerJugadora = allPlayers.find(jp => jp.id === me.jokerId);
        if (!jokerJugadora) return;
        const jugData = gameSession.inGamePlayerStats[jokerJugadora.id];
        const newParticipants: BattleParticipant[] = currentBattle.participants.map(p => {
            if (p.userProfileId === user.uid) { return { ...p, initialJugadoraId: p.jugadoraId, jugadoraId: jokerJugadora.id, jugadoraName: jokerJugadora.name, statValue: getBattleStatValueLocal(jugData.currentStats, statKey) }; }
            return p;
        });
        updateDocumentNonBlocking(gameRef, { currentBattle: { ...currentBattle, participants: newParticipants, jokerUser: user.uid }, [`playerStates.${user.uid}.jokersRemaining`]: me.jokersRemaining - 1 });
  };
  const handleRequestTimeout = () => {
        if (!user || !gameRef || !gameSession || !me) return;
        if (me.timeoutsRemaining <= 0) { toast({ variant: "destructive", title: t('game.no_timeouts') }); return; }
        const timeoutDur = gameSession.timeoutDuration || 30;
        updateDocumentNonBlocking(gameRef, { status: 'strategy', intermissionUntil: new Date(Date.now() + timeoutDur * 1000).toISOString(), [`playerStates.${user.uid}.timeoutsRemaining`]: me.timeoutsRemaining - 1, ...Object.fromEntries(gameSession.playerProfileIds.map(pid => [`playerStates.${pid}.isReady`, false])) });
  };
  const toggleDoubleMark = (rivalId: string) => {
        const isMarked = selectedDoubleMarkRivals.includes(rivalId);
        if (!isMarked && selectedDoubleMarkRivals.length >= 2) { toast({ variant: 'destructive', title: t('game.strategy.max_reached'), description: t('game.strategy.mark_limit_desc') }); return; }
        setSelectedDoubleMarkRivals(prev => isMarked ? prev.filter(id => id !== rivalId) : [...prev, rivalId]);
  };
  const togglePreferredCategory = (cat: string) => {
        const isSelected = selectedPreferredCategories.includes(cat);
        if (!isSelected && selectedPreferredCategories.length >= 2) { toast({ variant: 'destructive', title: t('game.strategy.max_reached'), description: t('game.strategy.style_limit_desc') }); return; }
        setSelectedPreferredCategories(prev => isSelected ? prev.filter(c => c !== cat) : [...prev, cat]);
  };

  const handleSaveGameStats = async () => {
        if (!firestore || !gameSession || !allPlayers) return;
        setIsSavingStats(true);
        try {
            const batch = writeBatch(firestore);
            const userIds = Object.keys(gameSession.gameStats);
            const machineTeamsSnap = await getDocs(collection(firestore, 'standard_teams'));
            const machineTeams = machineTeamsSnap.docs.map(d => d.data() as Team);
            for (const uid of userIds) {
                if (uid === 'machine-ai') continue;
                const playerState = gameSession.playerStates[uid];
                const teamStats = gameSession.gameStats[uid];
                let currentFunds = 0;
                const userTeamRef = doc(firestore, 'user_profiles', uid, 'teams', playerState.teamId);
                const rivalIds = gameSession.playerProfileIds.filter(id => id !== uid);
                const myScore = playerState.score;
                const topRivalScore = rivalIds.length > 0 ? Math.max(...rivalIds.map(rid => gameSession.playerStates[rid].score)) : 0;
                if (myScore > topRivalScore) {
                    for (const rid of rivalIds) {
                        const rivalState = gameSession.playerStates[rid];
                        const officialTeam = machineTeams.find(t => t.id === rivalState.teamId);
                        if (officialTeam && officialTeam.sparringValue) currentFunds += officialTeam.sparringValue;
                    }
                }
                for (const jId in teamStats) {
                    const player = allPlayers.find(p => p.id === jId);
                    if (player && player.cost > 0) {
                        const performance = teamStats[jId];
                        const netScore = performance.pointsWon - performance.pointsLost;
                        const priceChange = netScore * 10;
                        const newPrice = Math.max(player.baseCost, player.cost + priceChange);
                        const playerRef = doc(firestore, 'jugadoras_rookies', jId);
                        batch.update(playerRef, { cost: newPrice });
                        if (performance.pointsWon > performance.pointsLost) currentFunds += (performance.pointsWon - performance.pointsLost) * 5;
                    }
                }
                const teamSnap = await getDocs(query(collection(firestore, 'user_profiles', uid, 'teams'), where('id', '==', playerState.teamId)));
                const teamData = teamSnap.docs[0]?.data() as Team;
                if (teamData) {
                    const totalFunds = (teamData.virtualCurrency || 0) + currentFunds;
                    const newCat = calculateTeamCategory(totalFunds);
                    batch.update(userTeamRef, { virtualCurrency: totalFunds, category: newCat });
                }
            }
            await batch.commit();
            toast({ title: t('common.success'), description: 'Fondos, categorías y valores de mercado actualizados.' });
            router.push('/dashboard');
        } catch (e: any) { toast({ variant: 'destructive', title: t('common.error'), description: e.message }); } finally { setIsSavingStats(false); }
  };

  const renderContent = () => {
    if (isGameLoading || !user || isProfileLoading || !userProfile) return <Loader2 className="h-16 w-16 animate-spin text-primary mx-auto" />;
    if (!gameSession) return <div className="text-center"><h1>{t('common.error')}</h1><Link href="/dashboard"><Button>{t('common.back')}</Button></Link></div>;
    
    if (!gameSession.playerProfileIds.includes(user.uid)) return gameSession.status === 'waiting' ? (
        <div className="text-center">
            <h1 className="text-2xl md:text-4xl font-headline font-bold mt-4">{t('dashboard.join')}</h1>
            <Card className="mt-6 max-w-sm mx-auto w-full glass-bezel"><CardContent className="pt-6 space-y-4">
                    <Label>{t('profile.my_teams')}</Label>
                    <Select value={selectedTeamId} onValueChange={setSelectedTeamId} disabled={areUserTeamsLoading || !userTeams}><SelectTrigger><SelectValue placeholder="..." /></SelectTrigger><SelectContent>{userTeams?.map(team => <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>)}</SelectContent></Select>
                    <Button onClick={handleJoinGame} disabled={isJoining || !selectedTeamId} className="w-full">{isJoining ? <Loader2 className="animate-spin" /> : t('dashboard.join')}</Button>
            </CardContent></Card>
        </div>
    ) : <div className="text-center"><h1>{t('common.error')}</h1><Link href="/dashboard"><Button className="mt-4">{t('common.back')}</Button></Link></div>;
    
    switch (gameSession.status) {
      case 'waiting': return (
        <div className="text-center">
            <h1 className="text-2xl md:text-4xl font-headline font-bold mt-4 text-white">{t('game.wait_players')}</h1>
            <Card className="mt-6 max-w-sm mx-auto w-full glass-bezel">
                <CardHeader><CardTitle className="text-white">{t('game.session_code')}: <span className="text-accent cursor-pointer" onClick={copyCodeToClipboard}>{gameSession.sessionCode}</span></CardTitle></CardHeader>
                <CardContent>
                    <div className="flex items-center justify-center gap-2 text-white/80"><Users /> <p>{gameSession.playerProfileIds.length} / {gameSession.maxPlayers}</p></div>
                    <div className="mt-6 space-y-2">
                        {isHost && <Button onClick={handleStartGame} disabled={gameSession.playerProfileIds.length < gameSession.minPlayers || isStartingGame} className="w-full">{t('game.start_setup')}</Button>}
                        <Button variant="outline" className="w-full" onClick={handleLeaveLobby}>{isHost ? t('game.cancel_game') : t('game.leave_game')}</Button>
                    </div>
                </CardContent>
            </Card>
        </div>
      );
      case 'strategy': 
        if (gameSession.isQuarterSummary && gameSession.intermissionUntil) return <IntermissionScreen gameSession={gameSession} allPlayers={allPlayers || []} />;
        if (me?.isReady && !gameSession.intermissionUntil) return (
            <div className="text-center space-y-6">
                <Loader2 className="animate-spin mx-auto h-16 w-16 text-accent" />
                <h1 className="text-2xl font-headline font-bold text-white">{t('game.waiting_others')}</h1>
                <Button variant="outline" onClick={handleUnready} className="glass-bezel-interactive"><RotateCcw className="mr-2 h-4 w-4" /> CAMBIAR ESTRATEGIA</Button>
            </div>
        );
        return (
            <div className="w-full max-w-7xl mx-auto p-4 space-y-12">
                <header className="flex flex-col items-center gap-8 border-b border-white/5 pb-8">
                    <div className="w-full flex items-center justify-between">
                         <Button variant="ghost" onClick={() => router.push('/dashboard')} className="glass-bezel-interactive px-6 border-white/10 text-white/40 font-black uppercase text-[10px]">
                            <ArrowLeft className="h-4 w-4 mr-2" /> {t('common.back')}
                         </Button>
                         <h1 className="text-3xl md:text-6xl main-title-3d drop-shadow-2xl">{t('game.strategy_title')}</h1>
                         {gameSession.intermissionUntil ? <SmallAnalogClock intermissionUntil={gameSession.intermissionUntil} /> : <div className="w-[100px]" />}
                    </div>
                    
                    <ImpactButton 
                        onClick={handleReadyForBattle} 
                        disabled={selectedStarters.length !== 5 || !selectedJokerId} 
                        className="h-20 px-20 text-3xl shadow-[0_0_60px_rgba(251,191,36,0.6)] border-accent/60"
                    >
                        ESTOY LISTO
                    </ImpactButton>
                </header>
                
                {/* Top Section: Team Roster Selection */}
                <section className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                             <h2 className="text-2xl font-black uppercase text-white tracking-widest flex items-center gap-3">
                                 <Users className="text-accent" /> {t('game.starters')}
                             </h2>
                             <p className="text-[10px] text-white/40 font-bold uppercase mt-1">Selecciona 5 titulares y 1 comodín super joker</p>
                        </div>
                        <div className="flex gap-4">
                             <Badge className={cn("px-4 py-1 text-xs font-black uppercase border-2", selectedStarters.length === 5 ? "bg-green-500/20 border-green-400 text-green-400" : "bg-primary/20 border-primary/40 text-primary")}>
                                {selectedStarters.length} / 5 TITULARES
                             </Badge>
                             {me?.teamCategory && <Badge className="bg-accent/20 border-accent/40 text-accent text-xs font-black uppercase px-4 py-1">CATEGORÍA {(me.teamCategory || 'D').toUpperCase()}</Badge>}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
                        {myTeam.map((player) => {
                            const isStarter = selectedStarters.some(p => p.id === player.id);
                            const isJoker = selectedJokerId === player.id;
                            return (
                                <div key={player.id} className="relative group transition-all duration-300">
                                    <PlayerCard player={player} expandable={true} isSelected={isJoker} className={cn("transition-all duration-300", isStarter && "ring-4 ring-blue-500", isJoker && "ring-4 ring-yellow-400")} currentEnergy={gameSession.inGamePlayerStats?.[player.id]?.currentEnergy} maxEnergy={gameSession.inGamePlayerStats?.[player.id]?.initialEnergy} initialStats={gameSession.inGamePlayerStats?.[player.id]?.initialStats} currentStats={gameSession.inGamePlayerStats?.[player.id]?.currentStats} />
                                    <div className="absolute bottom-20 left-0 right-0 flex flex-col gap-1.5 px-2 pointer-events-none group-hover:pointer-events-auto opacity-0 group-hover:opacity-100 transition-opacity z-50">
                                        <Button size="sm" variant={isStarter ? "default" : "secondary"} className={cn("h-10 text-[10px] font-black w-full shadow-2xl border border-white/20", isStarter && "bg-blue-600 text-white")} onClick={(e) => { e.stopPropagation(); if (isStarter) setSelectedStarters(prev => prev.filter(p => p.id !== player.id)); else { if (isJoker) setSelectedJokerId(null); if (selectedStarters.length < 5) setSelectedStarters(prev => [...prev, player]); } }}>
                                            {isStarter ? t('game.strategy.remove_starter') : t('game.strategy.set_starter')}
                                        </Button>
                                        <Button size="sm" variant={isJoker ? "default" : "secondary"} className={cn("h-10 text-[10px] font-black w-full shadow-2xl border border-white/20", isJoker && "bg-yellow-500 text-black")} onClick={(e) => { e.stopPropagation(); if (isJoker) setSelectedJokerId(null); else { setSelectedStarters(prev => prev.filter(p => p.id !== player.id)); setSelectedJokerId(player.id); } }}>
                                            {isJoker ? t('game.strategy.remove_joker') : t('game.strategy.set_joker')}
                                        </Button>
                                    </div>
                                    {isJoker && (
                                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-50 bg-yellow-400 text-black font-black text-[8px] px-3 py-0.5 rounded-full border border-black shadow-lg">COMODÍN</div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Bottom Section: Tactics & Resources */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
                    <div className="xl:col-span-7 space-y-8">
                        <Card className="glass-bezel border-white/10 overflow-hidden relative">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-accent/40 to-transparent" />
                            <CardContent className="p-8 space-y-10">
                                <div className="w-full flex flex-col items-center gap-6">
                                    <span className="text-xs uppercase font-black text-accent tracking-[0.4em] drop-shadow-md">{t('game.strategy.style_label')}</span>
                                    <RadioGroup value={selectedStyle} onValueChange={(v) => { setSelectedStyle(v as GameStrategyStyle); setSelectedPreferredCategories([]); }} className="flex flex-wrap justify-center items-center gap-10 md:gap-16">
                                        <div className="flex flex-col items-center gap-3">
                                            <RadioGroupItem value="neutral" id="style-neutral" className="h-6 w-6 border-white/40 data-[state=checked]:border-white data-[state=checked]:bg-white" />
                                            <Label htmlFor="style-neutral" className="text-sm uppercase font-black cursor-pointer text-white/70 hover:text-white transition-colors">{t('game.strategy.style_neutral')}</Label>
                                        </div>
                                        <div className="flex flex-col items-center gap-3">
                                            <RadioGroupItem value="physical" id="style-physical" className="h-6 w-6 border-blue-500/60 text-blue-500 data-[state=checked]:bg-blue-500" />
                                            <Label htmlFor="style-physical" className="text-sm uppercase font-black text-blue-400/80 cursor-pointer hover:text-blue-400 transition-colors">{t('game.strategy.style_physical')}</Label>
                                        </div>
                                        <div className="flex flex-col items-center gap-3">
                                            <RadioGroupItem value="aesthetic" id="style-aesthetic" className="h-6 w-6 border-pink-500/60 text-pink-500 data-[state=checked]:bg-pink-500" />
                                            <Label htmlFor="style-aesthetic" className="text-sm uppercase font-black text-pink-400/80 cursor-pointer hover:text-pink-400 transition-colors">{t('game.strategy.style_aesthetic')}</Label>
                                        </div>
                                    </RadioGroup>
                                </div>

                                {selectedStyle !== 'neutral' && (
                                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="pt-8 border-t border-white/5 flex flex-col items-center gap-4">
                                        <p className="text-[10px] uppercase font-black text-white/40 tracking-[0.3em]">{t('game.strategy.prioritize')}</p>
                                        <div className="flex flex-wrap gap-3 justify-center">
                                            {(selectedStyle === 'physical' ? physicalCategories : aestheticCategories).map(cat => (
                                                <Button key={cat} size="sm" variant={selectedPreferredCategories.includes(cat) ? "default" : "outline"} className={cn("h-10 px-6 text-[10px] font-black uppercase rounded-full transition-all border-white/10", selectedPreferredCategories.includes(cat) && (selectedStyle === 'physical' ? "bg-blue-600 shadow-[0_0_20px_rgba(37,99,235,0.4)]" : "bg-pink-600 shadow-[0_0_20px_rgba(219,39,119,0.4)]"))} onClick={() => togglePreferredCategory(cat)}>
                                                    {t(`stats.${cat}`)}
                                                </Button>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}
                            </CardContent>
                        </Card>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Card className="glass-bezel bg-yellow-400/5 border-yellow-400/20">
                                <CardContent className="p-6 space-y-4">
                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-3"><Zap className="h-5 w-5 text-yellow-400" /><span className="text-sm font-black uppercase text-yellow-400 tracking-widest">Super Jokers</span></div>
                                        <div className="flex gap-2">
                                            {Array.from({ length: 4 }).map((_, i) => (
                                                <div key={i} className={cn("w-3 h-3 rounded-full border shadow-sm transition-all", i < (me?.jokersRemaining ?? 0) ? "bg-yellow-400 border-yellow-200" : "bg-transparent border-white/10")} />
                                            ))}
                                        </div>
                                    </div>
                                    <p className="text-[9px] text-white/40 italic leading-snug">Los Jokers ignoran el cansancio y asumen el duelo con fuerza total sin dañar a la jugadora original.</p>
                                </CardContent>
                            </Card>
                            
                            <Card className="glass-bezel bg-primary/5 border-primary/20">
                                <CardContent className="p-6 space-y-4">
                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-3"><Timer className="h-5 w-5 text-primary" /><span className="text-sm font-black uppercase text-primary tracking-widest">Timeouts</span></div>
                                        <div className="flex gap-2">
                                            {Array.from({ length: 2 }).map((_, i) => (
                                                <div key={i} className={cn("w-3 h-3 rounded-full border shadow-sm transition-all", i < (me?.timeoutsRemaining ?? 0) ? "bg-primary border-primary" : "bg-transparent border-white/10")} />
                                            ))}
                                        </div>
                                    </div>
                                    <p className="text-[9px] text-white/40 italic leading-snug">Solicita un tiempo muerto durante la batalla para reorganizar tus titulares si el cansancio es crítico.</p>
                                </CardContent>
                            </Card>
                        </div>
                    </div>

                    <div className="xl:col-span-5 space-y-8">
                        <Card className="glass-bezel border-accent/20 overflow-hidden">
                            <CardHeader className="border-b border-white/5 bg-accent/5 p-6">
                                <CardTitle className="text-xl font-black uppercase text-accent tracking-[0.2em] flex items-center gap-4">
                                    <Target className="h-7 w-7" /> {t('game.strategy.rival_targets')}
                                </CardTitle>
                                <CardDescription className="text-[10px] text-white/40 uppercase font-black mt-2 tracking-widest">{t('game.strategy.rival_targets_desc')}</CardDescription>
                            </CardHeader>
                            <CardContent className="p-6">
                                {rivalPlayers.length > 0 ? (
                                    <div className="grid grid-cols-2 gap-4">
                                        {rivalPlayers.map(rival => {
                                            const isMarked = selectedDoubleMarkRivals.includes(rival.id);
                                            return (
                                                <div 
                                                    key={rival.id} 
                                                    onClick={() => toggleDoubleMark(rival.id)}
                                                    className={cn(
                                                        "relative cursor-pointer group rounded-2xl overflow-hidden border-2 transition-all aspect-[3/4] shadow-2xl",
                                                        isMarked ? "border-red-500 ring-4 ring-red-600/30" : "border-white/5 hover:border-white/20"
                                                    )}
                                                >
                                                    <Image src={rival.imageUrl} alt="" fill className={cn("object-cover grayscale-[0.4] group-hover:grayscale-0 transition-all duration-700", isMarked && "grayscale-0 scale-110")} />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
                                                    <div className="absolute bottom-3 left-3 right-3 z-10">
                                                        <p className="text-[10px] font-black uppercase truncate text-white drop-shadow-2xl">{rival.name}</p>
                                                        <Badge variant="outline" className="bg-black/60 text-[8px] h-4 mt-1 border-white/10 text-white/50 px-2 font-black">POWER {calculateOverallScore(rival.stats)}</Badge>
                                                    </div>
                                                    {isMarked && (
                                                        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="absolute inset-0 bg-red-600/20 flex items-center justify-center backdrop-blur-[2px]">
                                                            <div className="bg-red-600 text-white p-3 rounded-full shadow-[0_0_30px_rgba(239,68,68,0.8)] animate-pulse border-2 border-white/40">
                                                                <Crosshair className="h-8 w-8" />
                                                            </div>
                                                        </motion.div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="py-20 text-center border-4 border-dashed border-white/5 rounded-3xl bg-white/5">
                                        <Users className="h-16 w-16 text-white/5 mx-auto mb-6" />
                                        <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em] italic">Esperando escuadrones...</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                        
                        <GameStatsDashboard team={myTeam} stats={gameStatsForUser} />
                    </div>
                </div>
            </div>
        );
      case 'battle': 
        const battle = gameSession.currentBattle;
        if (!battle || !me) return <Loader2 className="animate-spin mx-auto h-12 w-12 text-primary" />;
        const baseCat = battle.statCategorySelected.split('.')[0];
        const displayColor = statColors[baseCat] || "#ffffff";
        return (
            <div className="w-full h-full min-h-screen flex flex-col justify-between p-0 relative bg-[radial-gradient(circle_at_top_right,_rgba(30,64,175,0.15),_transparent_40%)] overflow-hidden">
                <header className="w-full flex justify-between items-center z-50 bg-gradient-to-b from-black/95 to-transparent pt-4 pb-2 px-4">
                  <div className="flex items-center gap-2 md:gap-4 text-left">
                    {me.teamLogoUrl && (<div className="relative flex flex-col items-center gap-0.5"><div className="relative w-10 h-10 md:w-16 md:h-16 rounded-full overflow-hidden border-2 border-primary shadow-[0_0_15px_rgba(var(--primary),0.3)]"><Image src={me.teamLogoUrl} alt="" fill className="object-cover" /></div><Badge className="bg-black/60 border-primary/30 text-primary text-[7px] md:text-[9px] uppercase font-black h-4 px-1.5">CAT {(me.teamCategory || 'D').toUpperCase()}</Badge></div>)}
                    <div className="flex items-center gap-2 md:gap-3"><span className="text-2xl md:text-5xl font-black tabular-nums text-primary drop-shadow-[0_0_15px_rgba(var(--primary),0.5)]">{me.score}</span><div className="flex flex-col items-start"><p className="text-[9px] md:text-xs font-bold text-primary uppercase leading-tight">{me.username}</p><span className="text-xs md:text-sm">{getFlag(me.countryCode)}</span></div></div>
                  </div>
                  <div className="text-center self-start pt-2">
                    <p className="text-[8px] md:text-[11px] uppercase font-bold tracking-widest text-muted-foreground mb-0.5">Round {gameSession.currentRound + 1} / {gameSession.numberOfRounds}</p>
                    {gameSession.currentRound >= gameSession.roundsPerQuarter * 4 && <Badge className="bg-red-600 text-white font-black animate-pulse">ALARGUE</Badge>}
                  </div>
                  <div className="flex items-center gap-2 md:gap-4 text-right">
                    {gameSession.playerProfileIds.filter(pid => pid !== user.uid).map(pid => {
                        const other = gameSession.playerStates[pid];
                        if (!other) return null;
                        return (<React.Fragment key={`rival-${pid}`}><div className="flex items-center gap-2 md:gap-3 justify-end"><span className="text-2xl md:text-5xl font-black tabular-nums text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.8)]">{other.score}</span><div className="flex flex-col items-end text-right"><p className="text-[9px] md:text-xs font-bold text-red-500 uppercase leading-tight">{other.username}</p><span className="text-xs md:text-sm">{getFlag(other.countryCode)}</span></div></div>{other.teamLogoUrl && (<div className="relative flex flex-col items-center gap-0.5"><div className="relative w-10 h-10 md:w-16 md:h-16 rounded-full overflow-hidden border-2 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)]"><Image src={other.teamLogoUrl} alt="" fill className="object-cover" /></div><Badge className="bg-black/60 border-red-500/30 text-red-500 text-[7px] md:text-[9px] uppercase font-black h-4 px-1.5">CAT {(other.teamCategory || 'D').toUpperCase()}</Badge></div>)}</React.Fragment>);
                    })}
                  </div>
                </header>
                <div className="flex-1 flex flex-col justify-around py-4">
                    <div className="text-center min-h-[120px] md:min-h-[160px] flex flex-col items-center justify-center relative">
                        <AnimatePresence mode="wait">
                            {!gameSession.currentBattleResultRevealed ? (
                                battle.strategicTeamId ? (
                                    <motion.div key="strategic-logo" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1.1 }} exit={{ opacity: 0, scale: 1.3 }} className="relative flex items-center justify-center h-28 w-28 md:h-40 md:w-40">
                                        <motion.div animate={{ rotate: 360 * 6 }} transition={{ duration: 3, ease: "easeInOut" }} className="relative w-24 h-24 md:w-36 md:h-36 rounded-full overflow-hidden border-4 border-white shadow-[0_0_50px_rgba(255,255,255,0.6)] z-10 bg-black"><Image src={gameSession.playerStates[battle.strategicTeamId]?.teamLogoUrl || ''} alt="" fill className="object-cover" /></motion.div>
                                        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 z-20"><Badge className="bg-white text-black font-black uppercase text-[9px] px-2 shadow-lg border-2 border-black/10">ESTRATEGIA {(gameSession.playerStates[battle.strategicTeamId]?.teamCategory || 'D').toUpperCase()}</Badge></div>
                                    </motion.div>
                                ) : ( <RouletteWheel key="random-roulette" selectedCategory={battle.statCategorySelected} /> )
                            ) : (
                                <motion.div key="result-text" initial={{ scale: 15, rotate: -1440, opacity: 0 }} animate={{ scale: 1.1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 100, damping: 15 }} style={{ backgroundColor: displayColor }} className={cn("px-6 py-2.5 md:px-10 md:py-4 rounded-xl border-4 border-white shadow-[0_0_60px_rgba(0,0,0,0.6)] flex items-center justify-center", battle.strategicTeamId ? "fire-text-intense" : "violent-spin-entry")}>
                                    <p className="text-xl sm:text-4xl font-black tracking-widest text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)] uppercase">{getBattleStatNameLocal(battle.statCategorySelected)}</p>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                    <div className="grid grid-cols-2 gap-4 items-center justify-items-center px-4">
                        {[...battle.participants].sort((a,b) => a.userProfileId === user.uid ? -1 : 1).map((participant, pIdx) => {
                            const isLeft = pIdx === 0;
                            const card = allPlayers?.find(p => p.id === participant.jugadoraId);
                            const supportCard = participant.supportJugadoraId ? allPlayers?.find(p => p.id === participant.supportJugadoraId) : null;
                            const playerState = gameSession.playerStates[participant.userProfileId];
                            if (!card || !playerState) return null;
                            const winEntry = battle.winners.find(w => w.userProfileId === participant.userProfileId);
                            const isWinner = !!(winEntry && winEntry.pointsAwarded > 0);
                            const isDraw = battle.winners.length === battle.participants.length && battle.winners.every(w => w.pointsAwarded === 0);
                            const otherParticipant = battle.participants.find(p => p.userProfileId !== participant.userProfileId);
                            const isBeingMarked = otherParticipant?.isDoubleMarked;
                            const shouldShow = gameSession.currentBattleResultRevealed;
                            const isViolentLoss = !isWinner && !isDraw && isBeingMarked;
                            let currentScale = (participant.isDoubleMarked || isBeingMarked) ? 1.05 : 1.0; 
                            if (shouldShow && isWinner) currentScale = isBeingMarked ? 1.4 : 1.2;
                            else if (shouldShow && !isWinner && !isDraw) currentScale = 0.8;
                            const zIndex = isWinner && shouldShow ? 100 : (participant.isDoubleMarked ? 50 : 10);
                            return (
                                <div key={participant.userProfileId} style={{ zIndex, position: 'relative' }} className="flex flex-col items-center gap-3 w-full max-w-[220px] sm:max-w-[420px] animate-battle-card-reveal">
                                    <motion.div animate={{ scale: currentScale }} transition={{ type: "spring", stiffness: 300, damping: 20 }} className="w-full relative aspect-[3/4]">
                                        <div className={cn("absolute inset-0 transition-all duration-500", shouldShow && isWinner ? "shadow-[0_0_60px_rgba(234,179,8,0.5)] z-[100]" : shouldShow ? "opacity-30 grayscale-[0.7]" : "opacity-100")}><PlayerCard player={card} expandable={false} currentEnergy={gameSession.inGamePlayerStats?.[card.id]?.currentEnergy} maxEnergy={gameSession.inGamePlayerStats?.[card.id]?.initialEnergy} initialStats={gameSession.inGamePlayerStats?.[card.id]?.initialStats} currentStats={gameSession.inGamePlayerStats?.[card.id]?.currentStats} activeStat={battle.statCategorySelected} /></div>
                                        {supportCard && (<motion.div initial={{ x: isLeft ? 100 : -100, y: 100, opacity: 0 }} animate={{ x: isLeft ? 50 : -50, y: 50, scale: 0.75, rotate: isLeft ? 10 : -10, opacity: 1 }} style={{ zIndex: 60 }} className={cn("absolute inset-0 shadow-2xl", isLeft ? "origin-bottom-right" : "origin-bottom-left")}><PlayerCard player={supportCard} expandable={false} activeStat={battle.statCategorySelected} className="border-2 border-red-600 shadow-[0_0_40px_rgba(220,38,38,0.6)]" /><div className={cn("absolute -top-4 bg-red-600 text-white font-black px-2 py-0.5 rounded-sm text-[7px] border-2 border-white uppercase z-[70]", isLeft ? "left-2" : "right-2")}>Marca Doble</div></motion.div>)}
                                        {battle.jokerUser === participant.userProfileId && (<motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1.1, rotateY: 360 * 4, opacity: 1 }} className="absolute inset-0 flex items-center justify-center pointer-events-none z-[120]"><PlayerCard player={card} expandable={false} className="ring-4 ring-yellow-400 shadow-[0_0_40px_rgba(234,179,8,0.9)]" activeStat={battle.statCategorySelected} /><div className="absolute -top-6 bg-yellow-500 text-black font-black px-4 py-1 rounded-full text-xs animate-bounce border-2 border-black">SUPER JOKER</div></motion.div>)}
                                        {shouldShow && isWinner && (isBeingMarked || Math.random() > 0.5) && <CoinShower count={isBeingMarked ? 60 : 25} />}
                                        {shouldShow && ( <div className="explosion-container"><div className={cn("explosion-particle bg-primary", isViolentLoss && "violent")} /><div className={cn("result-overlay-text font-black", isWinner ? "text-yellow-400" : isDraw ? "text-white" : "text-red-500")}>{isDraw ? t('game.results.draw') : isWinner ? t('game.results.win') : t('game.results.lose')}</div></div> )}
                                    </motion.div>
                                    <div className="w-full h-16 md:h-28 flex items-center justify-center relative z-[130] mt-1"><BattleStatCoin value={participant.statValue} side={pIdx === 0 ? 'left' : 'right'} revealed={shouldShow} isMarked={isBeingMarked} /></div>
                                </div>
                            );
                        })}
                    </div>
                </div>
                <footer className="w-full flex justify-between items-end p-4 z-[60] bg-gradient-to-t from-black/90 to-transparent"><Button onClick={handleUseJoker} disabled={!!battle.jokerUser || me.jokersRemaining <= 0 || gameSession.currentBattleResultRevealed} variant="outline" className="h-14 md:h-20 px-4 md:px-10 glass-bezel-interactive border-yellow-500/60 text-yellow-400 font-black uppercase text-[10px] md:text-[12px] flex flex-col group shadow-xl"><div className="flex items-center gap-2 md:gap-3"><Zap className={cn("h-4 w-4 md:h-6 md:w-6", me.jokersRemaining > 0 && "animate-pulse")} /> <span>JOKER ({me.jokersRemaining})</span></div></Button><Button onClick={handleRequestTimeout} disabled={me.timeoutsRemaining <= 0 || gameSession.currentBattleResultRevealed} variant="outline" className="h-14 md:h-20 px-4 md:px-10 glass-bezel-interactive border-primary/60 text-primary font-black uppercase text-[10px] md:text-[12px] flex flex-col group shadow-xl"><div className="flex items-center gap-2 md:gap-3"><Timer className="h-4 w-4 md:h-6 md:w-6" /> <span>TIMEOUT</span></div><div className="flex gap-1 mt-1">{Array.from({ length: 2 }).map((_, i) => (<div key={i} className={cn("w-2 h-2 md:w-3 md:h-3 rounded-full border-2 transition-all", i < me.timeoutsRemaining ? "bg-primary border-primary" : "bg-transparent border-white/20")} />))}</div></Button></footer>
            </div>
        );
      case 'completed': 
        const playersByScore = Object.values(gameSession.playerStates).sort((a,b) => b.score - a.score);
        const bestPlayers = Object.entries(gameSession.gameStats).map(([uid, stats]) => {
            let bestJId = ''; let bestNet = -Infinity;
            for (const jId in stats) { const net = stats[jId].pointsWon - stats[jId].pointsLost; if (net > bestNet) { bestNet = net; bestJId = jId; } }
            return { uid, player: allPlayers?.find(p => p.id === bestJId), netScore: bestNet };
        }).filter(b => b.player);
        const matchMVP = [...bestPlayers].sort((a,b) => b.netScore - a.netScore)[0];
        
        return (
            <div className="w-full max-w-6xl mx-auto p-4 md:p-8 space-y-12 pb-24">
                <header className="text-center space-y-4">
                    <SuperLeagueLogo className="h-20 mx-auto mb-6" />
                    <h1 className="text-4xl md:text-7xl main-title-3d">RESULTADOS DE LA ARENA</h1>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center bg-white/5 rounded-3xl p-8 border border-white/10 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-red-500/5 pointer-events-none" />
                    {playersByScore.map((p, i) => (
                        <div key={p.username} className={cn("flex items-center gap-6", i === 1 && "md:flex-row-reverse md:text-right")}>
                            <div className="relative"><div className="w-24 h-24 md:w-32 md:h-32 rounded-full border-4 border-primary overflow-hidden shadow-2xl bg-black"><Image src={p.teamLogoUrl || ''} alt="" fill className="object-cover" /></div><div className="absolute -bottom-2 left-1/2 -translate-x-1/2"><Badge className="bg-black text-white border-primary/50 text-[10px] px-3 font-black">CAT {p.teamCategory?.toUpperCase()}</Badge></div></div>
                            <div className="flex-1 space-y-1"><p className="text-white/40 uppercase font-black tracking-widest text-[10px]">{p.username}</p><p className="text-5xl md:text-8xl font-black main-title-3d">{p.score}</p></div>
                        </div>
                    ))}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 hidden md:block"><p className="text-6xl font-black text-white/10 italic">VS</p></div>
                </div>

                <section className="space-y-6">
                    <h2 className="text-2xl font-black uppercase text-accent flex items-center gap-3"><Medal className="h-6 w-6" /> SALÓN DE LAS REINAS</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                        {bestPlayers.map(b => (
                            <div key={b.uid} className="relative group">
                                <Card className={cn("glass-bezel p-6 border-white/10 overflow-hidden transition-all", matchMVP?.uid === b.uid && "border-accent shadow-[0_0_40px_rgba(var(--accent),0.2)]")}>
                                    <div className="flex gap-6 items-center">
                                        <div className="w-24 h-32 flex-shrink-0"><PlayerCard player={b.player!} expandable={false} forceBattleMode={true} /></div>
                                        <div className="flex-1 space-y-2">
                                            <Badge className="bg-white/10 text-white/60 font-bold uppercase text-[8px] tracking-widest">BEST OF {gameSession.playerStates[b.uid].username.toUpperCase()}</Badge>
                                            <h3 className="text-2xl font-black uppercase text-white truncate">{b.player?.name}</h3>
                                            <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-green-400" /><span className="text-xl font-black text-green-400">+{b.netScore}</span><span className="text-[10px] text-white/40 font-bold uppercase">Balance Neto</span></div>
                                        </div>
                                    </div>
                                    {matchMVP?.uid === b.uid && (
                                        <div className="absolute -top-1 -right-8 bg-accent text-black font-black uppercase text-[8px] py-4 px-12 rotate-45 shadow-xl border-b-2 border-white/20">REINA DEL PARTIDO</div>
                                    )}
                                </Card>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="space-y-6">
                    <h2 className="text-2xl font-black uppercase text-white flex items-center gap-3"><BarChart2 className="h-6 w-6" /> RENDIMIENTO POR RUBRO</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {Object.entries(gameSession.gameStats).map(([uid, stats]) => {
                            const catTotals: Record<string, number> = {};
                            Object.values(stats).forEach(ps => { Object.entries(ps.pointsByCat).forEach(([cat, pts]) => { catTotals[cat] = (catTotals[cat] || 0) + pts; }); });
                            return (
                                <Card key={uid} className="glass-bezel p-6 border-white/5 space-y-4">
                                    <p className="font-black text-xs text-white/60 uppercase tracking-widest border-b border-white/10 pb-2">{gameSession.playerStates[uid].username}</p>
                                    <div className="space-y-3">
                                        {Object.entries(catTotals).sort((a,b) => b[1] - a[1]).slice(0, 5).map(([cat, val]) => (
                                            <div key={cat} className="space-y-1">
                                                <div className="flex justify-between text-[9px] font-black uppercase text-white/40"><span>{t(`stats.${cat}`)}</span><span className={cn(val > 0 ? "text-green-400" : "text-red-400")}>{val > 0 ? `+${val}` : val}</span></div>
                                                <Progress value={Math.abs(val) * 10} className="h-1.5" indicatorClassName={val > 0 ? "bg-green-500" : "bg-red-500"} />
                                            </div>
                                        ))}
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                </section>

                <footer className="mt-12 flex flex-col md:flex-row justify-center items-center gap-8 border-t border-white/10 pt-12">
                    <ImpactButton onClick={handleSaveGameStats} icon={Save} disabled={isSavingStats} className="h-14 px-12">{isSavingStats ? 'ACTUALIZANDO MERCADO...' : 'GUARDAR ESTADÍSTICAS Y FINALIZAR'}</ImpactButton>
                    <ImpactButton href="/dashboard" icon={Home} className="h-14 px-8 opacity-60">ABANDONAR ARENA</ImpactButton>
                </footer>
            </div>
        );
      default: return <div className="text-center"><h1>{t('common.error')}</h1><Link href="/dashboard"><Button className="mt-4">{t('common.back')}</Button></Link></div>;
    }
  };
  return <main className="min-h-screen flex flex-col items-center justify-center bg-background relative p-0 overflow-x-hidden">{renderContent()}</main>;
}
