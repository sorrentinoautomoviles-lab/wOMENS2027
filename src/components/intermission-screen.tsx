'use client';

import React, { useState, useEffect } from 'react';
import type { GameSession, ValorQueen } from '@/lib/types';
import { SuperLeagueLogo } from '@/components/icons';
import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { PlayerCard } from './player-card';
import { motion } from 'framer-motion';
import { useTranslation } from '@/context/translation-context';

interface IntermissionScreenProps {
  gameSession: GameSession;
  allPlayers: ValorQueen[];
}

/**
 * Pantalla de intermedio que se muestra durante 10 segundos tras finalizar un cuarto.
 * Muestra el resumen de puntuaciones y estrellas del periodo con scroll habilitado.
 */
export function IntermissionScreen({ gameSession, allPlayers }: IntermissionScreenProps) {
  const [countdown, setCountdown] = useState<number>(0);
  const { t } = useTranslation();

  useEffect(() => {
    if (!gameSession.intermissionUntil) return;

    const endTime = new Date(gameSession.intermissionUntil).getTime();

    const updateCountdown = () => {
        const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
        setCountdown(remaining);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [gameSession.intermissionUntil]);


  const getBestPlayerForTeam = (userId: string) => {
    const teamStats = gameSession.gameStats?.[userId];
    if (!teamStats) return null;

    let bestPlayerId: string | null = null;
    let maxNetScore = -Infinity;

    for (const jugadoraId in teamStats) {
      const stats = teamStats[jugadoraId];
      const netScore = stats.pointsWon - stats.pointsLost;
      if (netScore > maxNetScore) {
        maxNetScore = netScore;
        bestPlayerId = jugadoraId;
      }
    }

    if (!bestPlayerId) {
        const teamPlayerIds = gameSession.playerStates[userId]?.team;
        if (teamPlayerIds && teamPlayerIds.length > 0) {
            bestPlayerId = teamPlayerIds[0];
            maxNetScore = 0;
        } else {
            return null;
        }
    }

    const bestPlayer = allPlayers.find(p => p.id === bestPlayerId);
    return { player: bestPlayer, score: maxNetScore };
  };

  const quarter = gameSession.roundsPerQuarter > 0 
    ? Math.floor((gameSession.currentRound - 1) / gameSession.roundsPerQuarter) + 1
    : 1;

  return (
    <div className="fixed inset-0 z-[200] flex flex-col bg-black/95 backdrop-blur-xl text-white p-4 md:p-8 animate-in fade-in duration-1000 overflow-y-auto">
      <div className="w-full max-w-5xl mx-auto flex flex-col items-center py-8">
        <SuperLeagueLogo className="h-16 md:h-20 w-auto mx-auto mb-6" />
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center w-full">
            <div className="lg:col-span-4 flex flex-col items-center gap-8">
                 <h2 className="text-center text-3xl md:text-4xl font-headline font-bold main-title-3d">
                    {t('game.intermission.summary')} {quarter}
                </h2>
                
                {/* Contador Digital Simplificado */}
                <div className="relative flex items-center justify-center w-32 h-32 md:w-48 md:h-48">
                    <motion.div 
                        animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.8, 0.5] }}
                        transition={{ repeat: Infinity, duration: 1 }}
                        className="absolute inset-0 bg-primary/20 rounded-full blur-2xl"
                    />
                    <span className="text-7xl md:text-9xl font-black text-white main-title-3d tabular-nums drop-shadow-[0_0_20px_rgba(var(--primary),0.5)]">
                        {countdown}
                    </span>
                </div>
                <p className="text-xs uppercase font-black tracking-[0.3em] text-primary/60">{t('game.intermission.next_phase')}</p>
            </div>

            <div className="lg:col-span-8 space-y-12">
                <div className="flex flex-row items-start justify-around gap-8">
                    {gameSession.playerProfileIds.map((userId, index) => {
                        const playerState = gameSession.playerStates[userId];
                        if (!playerState) return null;
                        return (
                            <React.Fragment key={userId}>
                                <div className="flex flex-col items-center gap-4 text-center">
                                    <div className="w-20 h-20 md:w-28 md:h-28 bg-muted rounded-full flex items-center justify-center relative overflow-hidden border-4 border-primary shadow-[0_0_30px_rgba(var(--primary),0.3)]">
                                        {playerState.teamLogoUrl ? (
                                            <Image src={playerState.teamLogoUrl} alt={`${playerState.username}'s logo`} fill className="object-cover" />
                                        ) : (
                                            <span className="text-2xl font-bold">{playerState.username.charAt(0)}</span>
                                        )}
                                    </div>
                                    <span className="font-bold text-lg md:text-xl max-w-32 truncate uppercase tracking-tighter">{playerState.username}</span>
                                    <span className="text-4xl md:text-6xl font-black text-primary drop-shadow-[0_0_10px_rgba(var(--primary),0.5)]">{playerState.score}</span>
                                </div>
                                {index < gameSession.playerProfileIds.length - 1 && (
                                    <div className="text-4xl font-thin text-muted-foreground/30 self-center px-4">VS</div>
                                )}
                            </React.Fragment>
                        );
                    })}
                </div>
                
                <div className="space-y-6">
                    <h3 className="text-center text-xl md:text-2xl font-headline border-y border-white/10 py-2 uppercase tracking-widest text-primary/80">{t('game.intermission.period_stars')}</h3>
                    <div className="flex flex-row items-center justify-around gap-8">
                        {gameSession.playerProfileIds.map(userId => {
                            const best = getBestPlayerForTeam(userId);
                            if (!best || !best.player) return <div key={userId} className="w-28 md:w-36" />;
                            return (
                                <div key={userId} className="flex flex-col items-center gap-4">
                                    <div className="w-28 md:w-36 scale-110">
                                        <PlayerCard player={best.player} expandable={false} isSelected={true} />
                                    </div>
                                    <Card className="text-center p-2 glass-bezel w-32 md:w-40 border-white/20">
                                        <p className="text-[10px] uppercase font-bold text-muted-foreground mb-0.5">{t('game.intermission.balance')}</p>
                                        <p className="text-lg font-black text-primary">{best.score > 0 ? `+${best.score}`: best.score}</p>
                                    </Card>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
        
        <div className="text-center mt-12 text-muted-foreground">
            <p className="text-[10px] font-black uppercase tracking-[0.4em] animate-pulse">
              {t('game.intermission.preparing')}
            </p>
        </div>
      </div>
    </div>
  );
}
