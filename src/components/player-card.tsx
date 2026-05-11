
'use client';

import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import type { ValorQueen, ValorQueenStats, PlayerClass, StatCategory } from '@/lib/types';
import { statCategories, playerClassBorderColors, calculateOverallScore, calculateEnergy, getStatScore } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSound } from '@/context/sound-context';
import { useTranslation } from '@/context/translation-context';
import { Coins } from 'lucide-react';

interface PlayerCardProps {
  player: ValorQueen;
  className?: string;
  onAction?: (() => void) | React.ReactNode;
  actionLabel?: string;
  expandable?: boolean;
  currentEnergy?: number;
  maxEnergy?: number;
  initialStats?: ValorQueenStats;
  currentStats?: ValorQueenStats;
  isSelected?: boolean;
  activeStat?: string;
  forceBattleMode?: boolean;
}

function SophisticatedStar({ score, onClick }: { score: number; onClick?: (e: React.MouseEvent) => void }) {
    return (
        <div 
            className={cn("relative flex items-center justify-center w-8 h-8 md:w-10 md:h-10 group", onClick && "cursor-pointer")}
            onClick={onClick}
        >
            <motion.div
                animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.8, 0.3], filter: ["blur(8px)", "blur(14px)", "blur(8px)"] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 bg-yellow-400/50 rounded-full z-0"
            />
            <svg viewBox="0 0 24 24" className="w-full h-full relative z-10 drop-shadow-[0_0_10px_rgba(234,179,8,0.8)]">
                <defs>
                    <linearGradient id="starGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" style={{ stopColor: '#fbbf24', stopOpacity: 1 }} />
                        <stop offset="100%" style={{ stopColor: '#d97706', stopOpacity: 1 }} />
                    </linearGradient>
                </defs>
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="url(#starGrad)" stroke="#fef3c7" strokeWidth="0.5" />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[9px] md:text-[11px] font-black text-black z-20 tracking-tighter">
                {score}
            </span>
        </div>
    );
}

function CircularEnergyGauge({ value, max }: { value: number; max: number }) {
    const percentage = Math.max(0, Math.min(100, (value / max) * 100));
    const radius = 12;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;
    return (
        <div className="relative flex items-center justify-center w-7 h-7 md:w-9 md:h-9 bg-black/70 backdrop-blur-md rounded-full border border-white/20">
            <svg className="w-7 h-7 md:w-9 md:h-9 -rotate-90">
                <circle cx="50%" cy="50%" r={radius} className="stroke-white/10 fill-none" strokeWidth="2.5" />
                <motion.circle cx="50%" cy="50%" r={radius} stroke="#eab308" strokeWidth="2.5" fill="none" strokeDasharray={circumference} animate={{ strokeDashoffset: offset }} transition={{ duration: 0.8 }} strokeLinecap="round" />
            </svg>
            <span className="absolute text-[8px] md:text-[10px] font-black text-white">{Math.round(value)}</span>
        </div>
    );
}

function PriceBadge({ cost }: { cost: number }) {
    const isFree = cost === 0;
    
    return (
        <div className={cn(
            "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border shadow-[0_0_15px_rgba(234,179,8,0.4)] relative overflow-hidden group min-w-[40px] justify-center",
            isFree 
                ? "bg-gradient-to-r from-emerald-600 via-green-500 to-emerald-600 border-green-300/60" 
                : "bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 border-yellow-300/60"
        )}>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            {!isFree && <Coins className="h-2 w-2 text-white drop-shadow-md" />}
            <span className="text-[7px] md:text-[8px] font-black text-white tracking-tighter drop-shadow-sm whitespace-nowrap uppercase">
                {isFree ? 'LIBRE' : `$${new Intl.NumberFormat().format(cost || 0)}`}
            </span>
        </div>
    );
}

export function PlayerCard({ 
  player, 
  className, 
  onAction, 
  actionLabel, 
  expandable = true, 
  currentEnergy, 
  maxEnergy,
  initialStats,
  currentStats,
  isSelected = false,
  activeStat,
  forceBattleMode = false
}: PlayerCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { playSound, playJokerSFX, playWindSFX, playRouletteSpin } = useSound();
  const { t } = useTranslation();

  const displayStats = currentStats || player.stats;
  const overallScore = calculateOverallScore(displayStats);
  const energyValue = typeof currentEnergy === 'number' ? currentEnergy : calculateEnergy(displayStats);
  const maxEnergyValue = typeof maxEnergy === 'number' ? maxEnergy : calculateEnergy(player.stats);
  const isBattleActive = forceBattleMode || !!activeStat;

  const handleToggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!expandable) return;
    
    const nextState = !isExpanded;
    if (nextState) {
        playRouletteSpin(); 
        playWindSFX();
    } else {
        playSound('click');
    }
    setIsExpanded(nextState);
  };

  const statsInfo = statCategories.map(cat => {
    const currentValue = getStatScore(displayStats[cat as keyof ValorQueenStats]);
    const baseValue = initialStats ? getStatScore(initialStats[cat as keyof ValorQueenStats]) : currentValue;
    const isFatigued = currentValue < baseValue;
    
    return {
        key: cat,
        label: t(`stats.${cat}`),
        value: currentValue,
        isFatigued
    };
  });

  const sortedStats = [...statsInfo].sort((a, b) => b.value - a.value);
  const topTwoKeys = sortedStats.slice(0, 2).map(s => s.key);
  const bottomTwoKeys = sortedStats.slice(-2).map(s => s.key);

  const getClassBannerStyles = (pClass: PlayerClass) => {
      switch(pClass) {
          case 'trans': return 'bg-red-600/95 border-red-400 shadow-[0_0_20px_rgba(239,68,68,0.5)]';
          case 'cisgenero': return 'bg-blue-600/95 border-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.5)]';
          case 'modelo_fitness': return 'bg-yellow-500/95 border-yellow-200 text-black shadow-[0_0_20px_rgba(234,179,8,0.5)]';
          case 'fisiculturista': return 'bg-green-600/95 border-green-400 shadow-[0_0_20px_rgba(34,197,94,0.5)]';
          default: return 'bg-slate-600/95 border-slate-400 shadow-[0_0_20px_rgba(100,116,139,0.5)]';
      }
  };

  return (
    <>
      <Card className={cn('overflow-hidden transition-all hover:shadow-2xl relative h-full', isSelected && 'ring-4 ring-accent', className)}>
        <CardContent className="p-0 relative h-full aspect-[3/4] bg-black">
          <div className="absolute inset-0 overflow-hidden">
             <div className="relative w-full h-full transform-gpu scale-100">
                <Image src={player.imageUrl || "https://picsum.photos/seed/player/400/600"} alt={player.name} fill className="object-cover" unoptimized={true} />
             </div>
          </div>
          
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent pointer-events-none" />
          
          <div className="absolute top-1 left-1 z-30">
            <SophisticatedStar score={overallScore} onClick={handleToggleExpand} />
          </div>
          <div className="absolute top-1 right-1 z-30"><CircularEnergyGauge value={energyValue} max={maxEnergyValue} /></div>

          <div className="absolute bottom-0 left-0 right-0 p-1.5 bg-black/90 backdrop-blur-lg border-t border-white/10 flex flex-col gap-1 z-40">
            <div className="flex items-center justify-between gap-1 px-0.5">
                <h3 className="text-[8px] md:text-[10px] font-black uppercase tracking-tight text-white truncate flex-1 leading-none shadow-sm">
                    {player.name}
                </h3>
                <PriceBadge cost={player.cost} />
            </div>

            {!isBattleActive ? (
                <div className="grid grid-cols-3 gap-x-1 gap-y-0.5">
                    {statsInfo.map((stat) => {
                        const isTop = topTwoKeys.includes(stat.key);
                        const isBottom = bottomTwoKeys.includes(stat.key);
                        const label = stat.label.substring(0, 3).toUpperCase();

                        return (
                            <div key={stat.key} className="flex items-center justify-between gap-0.5 leading-none">
                                <span className={cn(
                                    "text-[6px] md:text-[7px] font-bold",
                                    stat.isFatigued ? "text-red-500 animate-pulse" : "text-white/30"
                                )}>
                                    {label}
                                </span>
                                <span className={cn(
                                    "text-[7px] md:text-[8px] font-black",
                                    isTop ? "text-green-400" : isBottom ? "text-red-500" : "text-white/90"
                                )}>
                                    {stat.value}
                                </span>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className={cn("mt-0.5 w-full px-1 py-0.5 rounded-sm border text-[6px] md:text-[7px] font-black uppercase tracking-widest text-center shadow-2xl whitespace-nowrap overflow-hidden truncate", getClassBannerStyles(player.playerClass))}>
                    {t(`playerClasses.${player.playerClass}`)}
                </div>
            )}
          </div>
        </CardContent>
      </Card>

      <AnimatePresence>
        {expandable && isExpanded && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[300] bg-black/98 flex items-center justify-center p-4 backdrop-blur-xl" onClick={() => setIsExpanded(false)}>
            <motion.div 
                initial={{ scale: 0.5, rotateY: 180 }}
                animate={{ scale: 1, rotateY: 0 }}
                exit={{ scale: 0.5, rotateY: -180, opacity: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className={cn("relative aspect-[3/4] w-full max-w-[320px] md:max-w-[420px] overflow-hidden rounded-2xl shadow-[0_0_80px_rgba(0,0,0,0.8)] bg-card border-[6px]", playerClassBorderColors[player.playerClass])} 
                onClick={(e) => e.stopPropagation()}
            >
              <div className="absolute inset-0 bg-black">
                 <div className="relative w-full h-full">
                    <Image src={player.imageUrl || "https://picsum.photos/seed/player/400/600"} alt={player.name} fill className="object-cover" unoptimized={true} />
                 </div>
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-transparent to-transparent pointer-events-none" />
              
              <div className="absolute top-4 left-4 scale-150 z-40">
                <SophisticatedStar score={overallScore} onClick={handleToggleExpand} />
              </div>
              <div className="absolute top-4 right-4 scale-150 z-40"><CircularEnergyGauge value={energyValue} max={maxEnergyValue} /></div>
              
              <div className="absolute bottom-0 left-0 right-0 p-8 space-y-6 z-40">
                 <div className="flex items-end justify-between gap-6">
                    <h3 className="font-headline font-bold text-white text-3xl md:text-5xl fire-entry-text truncate drop-shadow-2xl">{player.name}</h3>
                    <div className="mb-2 scale-[1.5] md:scale-[1.8] transform-gpu origin-right"><PriceBadge cost={player.cost} /></div>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1">
                        <p className="text-white/70 text-xs uppercase font-black tracking-widest">{player.country}</p>
                        <p className="text-white text-xl font-black">{player.age} AÑOS</p>
                     </div>
                     <div className={cn("self-center inline-block px-3 py-1.5 rounded-sm border-2 text-[10px] md:text-[12px] font-black uppercase tracking-[0.2em] text-center shadow-xl", getClassBannerStyles(player.playerClass))}>
                        {t(`playerClasses.${player.playerClass}`)}
                     </div>
                 </div>
                 
                 <div className="grid grid-cols-3 gap-3 bg-black/60 p-4 rounded-xl border border-white/15 backdrop-blur-md shadow-inner">
                    {statsInfo.map((stat) => (
                        <div key={stat.key} className="flex flex-col">
                            <span className={cn(
                                "text-[8px] uppercase font-black tracking-tighter",
                                stat.isFatigued ? "text-red-500" : "text-white/50"
                            )}>
                                {stat.label}
                            </span>
                            <span className="text-base font-black text-white">
                                {stat.value}
                            </span>
                        </div>
                    ))}
                 </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
