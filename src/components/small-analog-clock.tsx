'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from '@/context/translation-context';

interface StrategicTimerProps {
  intermissionUntil?: string;
}

/**
 * Temporizador digital circular moderno.
 * Reemplaza al reloj analógico. Incluye un anillo de progreso amarillo
 * y se mantiene visible durante el scroll (sticky).
 */
export function SmallAnalogClock({ intermissionUntil }: StrategicTimerProps) {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [totalDuration, setTotalDuration] = useState<number>(0);
  const { t } = useTranslation();

  useEffect(() => {
    if (!intermissionUntil) return;

    const endTime = new Date(intermissionUntil).getTime();
    const startTime = Date.now();
    const initialDiff = Math.max(0, Math.ceil((endTime - startTime) / 1000));
    
    // Guardamos la duración inicial para el cálculo del círculo de progreso
    if (totalDuration === 0) setTotalDuration(initialDiff);

    const updateCountdown = () => {
      const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
      setSecondsRemaining(remaining);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [intermissionUntil, totalDuration]);

  if (secondsRemaining <= 0) return null;

  // Cálculo del progreso circular (0 a 100)
  const progress = totalDuration > 0 ? (secondsRemaining / totalDuration) * 100 : 0;
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="sticky top-4 z-[100] flex flex-col items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-500 pointer-events-none">
      <div className="relative w-20 h-20 md:w-24 md:h-24 flex items-center justify-center">
        {/* Fondo del círculo con desenfoque de cristal */}
        <div className="absolute inset-0 bg-black/60 backdrop-blur-md rounded-full border border-white/10 shadow-2xl" />
        
        {/* Anillo de progreso SVG */}
        <svg className="w-full h-full -rotate-90 relative z-10">
          {/* Círculo de fondo (guía) */}
          <circle
            cx="50%"
            cy="50%"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="4"
          />
          {/* Círculo de progreso amarillo */}
          <motion.circle
            cx="50%"
            cy="50%"
            r={radius}
            fill="none"
            stroke="#fbbf24" // Amarillo Oro
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, ease: "linear" }}
            className="drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]"
          />
        </svg>

        {/* Texto digital central */}
        <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
          <span className="text-2xl md:text-3xl font-black text-white tabular-nums drop-shadow-md">
            {secondsRemaining}
          </span>
          <span className="text-[7px] uppercase font-black text-accent tracking-tighter -mt-1">{t('game.strategy.seconds_short')}</span>
        </div>
      </div>
      
      <div className="bg-accent/20 backdrop-blur-sm px-3 py-0.5 rounded-full border border-accent/30 shadow-lg">
        <p className="text-[8px] font-black uppercase tracking-[0.2em] text-accent animate-pulse">
          {t('game.strategy.active')}
        </p>
      </div>
    </div>
  );
}
