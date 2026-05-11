'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';
import { useSound } from '@/context/sound-context';
import { useTranslation } from '@/context/translation-context';

interface DashboardButtonProps {
  id?: string;
  href?: string;
  onClick?: () => void;
  icon: LucideIcon;
  title: string;
  description: string;
  className?: string;
  disabled?: boolean;
}

const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
};

const hoverVariants = {
  hover: { 
      y: -5,
      boxShadow: "0 12px 30px hsla(221, 100%, 66%, 0.4)",
      borderColor: "hsla(221, 100%, 66%, 1)",
      transition: { type: "spring", stiffness: 300, damping: 15 } 
    },
};

export function DashboardButton({ id, href, onClick, icon: Icon, title, description, className, disabled = false }: DashboardButtonProps) {
  const { playSound } = useSound();
  const { t } = useTranslation();
  const isExternal = href?.startsWith('http');
  const Comp = href && !disabled ? (isExternal ? 'a' : Link) : 'div';
  const isClickable = !disabled && (href || onClick);

  const handleInteraction = () => {
    if (!isClickable) return;
    playSound();
    if (onClick) {
      onClick();
    }
  };

  return (
    <motion.div variants={itemVariants} whileHover={isClickable ? "hover" : ""} className={cn("h-full", id === 'telegram-play' && 'sm:col-span-2')}>
        <Comp
            {...(isExternal ? { href, target: "_blank", rel: "noopener noreferrer" } : { href: href as string })}
            onClick={isClickable ? handleInteraction : undefined}
            className={cn(
                "group relative flex h-full flex-col items-start justify-between rounded-xl p-5 text-left transition-all glass-bezel",
                isClickable ? 'cursor-pointer glass-bezel-interactive' : 'cursor-not-allowed',
                disabled ? 'opacity-50' : 'border-white/10',
                className
            )}
        >
            <div>
                <div className={cn(
                    "mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-white/10 bg-white/5 transition-all",
                    id === 'telegram-play' ? "text-yellow-400 group-hover:text-yellow-300 shadow-[0_0_15px_rgba(234,179,8,0.4)]" : "text-accent group-hover:text-white group-hover:border-accent"
                )}>
                    <Icon className="h-6 w-6" />
                </div>

                <h3 className={cn(
                    "text-lg font-headline font-bold text-white shadow-sm",
                    id === 'telegram-play' && "text-xl sm:text-2xl leading-tight"
                )}>
                    {id === 'telegram-play' ? (
                        <>
                            {t('dashboard.telegram_prefix')}
                            <span className="text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.6)]">
                                {t('dashboard.telegram_highlight')}
                            </span>
                        </>
                    ) : title}
                </h3>
                <p className="mt-1 text-sm text-white/70 group-hover:text-white/90 transition-colors">{description}</p>
            </div>
            
            {disabled && (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-black/30 backdrop-blur-[2px]">
                    <span className="font-bold text-sm text-white/80">Próximamente</span>
                </div>
            )}

            {/* Glowing selection indicator */}
            <div className={cn(
                "absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none ring-2 ring-inset",
                id === 'telegram-play' ? "ring-yellow-400/50" : "ring-accent/50"
            )} />
        </Comp>
    </motion.div>
  );
}
