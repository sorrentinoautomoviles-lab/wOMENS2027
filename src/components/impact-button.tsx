'use client';

import { motion } from 'framer-motion';
import { useSound } from '@/context/sound-context';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';

interface ImpactButtonProps {
  onClick?: (e: React.MouseEvent) => void;
  href?: string;
  children: React.ReactNode;
  icon?: LucideIcon;
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

/**
 * Un botón de alto impacto con efecto vidrio (glassmorphism) y texto 3D.
 * Incluye animaciones de Framer Motion y efectos de sonido integrados.
 */
export function ImpactButton({ 
  onClick, 
  href, 
  children, 
  icon: Icon, 
  className, 
  disabled = false,
  type = 'button'
}: ImpactButtonProps) {
  const { playSound } = useSound();

  const handleInteraction = (e: React.MouseEvent) => {
    if (disabled) return;
    playSound('click');
    if (onClick) {
      // Si hay un onClick, prevenimos el comportamiento por defecto si no es submit
      if (type !== 'submit') e.preventDefault();
      e.stopPropagation();
      onClick(e);
    }
  };

  const content = (
    <motion.div
      whileHover={!disabled ? { 
        scale: 1.05, 
        y: -3,
        boxShadow: "0 15px 45px -10px hsla(var(--accent), 0.6)",
      } : {}}
      whileTap={!disabled ? { scale: 0.92 } : {}}
      className={cn(
        "glass-bezel group relative flex items-center justify-center gap-3 px-8 py-4 overflow-hidden rounded-xl border-white/20 min-w-[220px]",
        !disabled ? "glass-bezel-interactive cursor-pointer" : "opacity-50 cursor-not-allowed",
        className
      )}
    >
      {/* Reflejo de luz animado al pasar el mouse */}
      {!disabled && (
        <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out" />
      )}
      
      {/* Sombra de apoyo para el texto */}
      <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity" />

      {Icon && (
        <Icon className="w-6 h-6 text-accent group-hover:text-white transition-colors drop-shadow-[0_0_10px_rgba(var(--accent),0.7)] z-10" />
      )}
      
      <span className="main-title-3d text-lg md:text-xl font-black uppercase tracking-[0.18em] drop-shadow-xl group-hover:brightness-125 transition-all z-10">
        {children}
      </span>

      {/* Brillo perimetral */}
      {!disabled && (
        <div className="absolute inset-0 rounded-xl ring-2 ring-inset ring-accent/0 group-hover:ring-accent/40 transition-all pointer-events-none" />
      )}
    </motion.div>
  );

  if (href && !disabled) {
    return (
      <Link href={href} onClick={() => playSound('click')} className="block no-underline outline-none focus:outline-none">
        {content}
      </Link>
    );
  }

  return (
    <button 
      type={type}
      onClick={handleInteraction} 
      disabled={disabled}
      className="block w-full md:w-auto appearance-none bg-transparent border-none p-0 outline-none focus-visible:ring-4 focus-visible:ring-accent rounded-xl"
    >
      {content}
    </button>
  );
}
