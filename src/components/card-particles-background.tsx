'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PlayerCard } from './player-card';
import type { ValorQueen } from '@/lib/types';
import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';

interface ParticleCard {
  id: string;
  player: ValorQueen;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  duration: number;
}

export function CardParticlesBackground() {
  const [particles, setParticles] = useState<ParticleCard[]>([]);
  const { firestore } = useFirebase();

  // Obtenemos las jugadoras reales de la base de datos
  const playersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'jugadoras_rookies');
  }, [firestore]);

  const { data: allPlayers } = useCollection<ValorQueen>(playersQuery);

  useEffect(() => {
    // Solo generamos partículas si tenemos jugadoras cargadas
    if (!allPlayers || allPlayers.length === 0) return;

    // Función para generar una partícula aleatoria
    const generateParticle = () => {
      const randomPlayer = allPlayers[Math.floor(Math.random() * allPlayers.length)];
      
      // Lógica para evitar el centro (donde está la caja de login)
      let x, y;
      const side = Math.floor(Math.random() * 4); // 0: top, 1: bottom, 2: left, 3: right
      
      if (side === 0) { // Top
        x = Math.random() * 100;
        y = Math.random() * 20;
      } else if (side === 1) { // Bottom
        x = Math.random() * 100;
        y = 80 + Math.random() * 20;
      } else if (side === 2) { // Left
        x = Math.random() * 20; // Un poco más de margen
        y = Math.random() * 100;
      } else { // Right
        x = 80 + Math.random() * 20; // Un poco más de margen
        y = Math.random() * 100;
      }

      return {
        id: Math.random().toString(36).substring(7) + Date.now(),
        player: randomPlayer,
        x,
        y,
        scale: 0.6 + Math.random() * 0.4,
        rotation: Math.random() * 360,
        duration: 35 + Math.random() * 25, // Rotación lenta y elegante
      };
    };

    // Inicializar con 10 partículas para mayor dinamismo
    if (particles.length === 0) {
        const initialParticles = Array.from({ length: 10 }, generateParticle);
        setParticles(initialParticles);
    }

    // Ciclo para ir renovando las cartas del fondo
    const interval = setInterval(() => {
      setParticles(prev => {
        const next = [...prev];
        next.shift(); // Quitamos la más antigua
        next.push(generateParticle()); // Añadimos una nueva jugadora al azar
        return next;
      });
    }, 4500); // Intervalo ligeramente más rápido para mantener el ritmo con más cartas

    return () => clearInterval(interval);
  }, [allPlayers, particles.length]);

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      <AnimatePresence>
        {particles.map((p) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, scale: 0.2, filter: 'blur(40px)' }}
            animate={{ 
              opacity: 0.75, // Un poco más de opacidad para colores vivos
              scale: p.scale, 
              filter: 'blur(0px)',
              rotate: p.rotation + 360,
              x: `${p.x}vw`,
              y: `${p.y}vh`,
            }}
            exit={{ 
              opacity: 0, 
              scale: p.scale * 2.8, // Tamaño significativamente mayor antes de desaparecer
              filter: 'blur(60px)',
              transition: { duration: 7, ease: "easeOut" }
            }}
            transition={{ 
              opacity: { duration: 6 },
              scale: { duration: 6 },
              filter: { duration: 6 },
              rotate: { duration: p.duration, repeat: Infinity, ease: "linear" },
              default: { duration: 1.5 } 
            }}
            className="absolute w-[220px] md:w-[320px] aspect-[3/4]"
            style={{ 
              left: 0, 
              top: 0,
              transform: 'translate(-50%, -50%)'
            }}
          >
            <PlayerCard 
              player={p.player} 
              expandable={false} 
              forceBattleMode={true}
              className="shadow-[0_0_50px_rgba(0,0,0,0.6)] brightness-110 contrast-125" 
            />
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Capa de atmósfera mística */}
      <div className="absolute inset-0 opacity-40 pointer-events-none bg-[radial-gradient(circle_at_center,_transparent_25%,_rgba(0,0,0,0.6)_100%)]" />
      <div className="absolute inset-0 opacity-10 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]" />
    </div>
  );
}
