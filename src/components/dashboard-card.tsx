'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface DashboardCardProps {
  href?: string;
  onClick?: () => void;
  icon: LucideIcon;
  title: string;
  description: string;
  imageUrl: string;
  className?: string;
  disabled?: boolean;
}

const cardHoverVariants = {
  hover: { scale: 1.05, transition: { type: "spring", stiffness: 400, damping: 17 } },
};

const imageHoverVariants = {
  hover: { scale: 1.1, transition: { duration: 0.4, ease: "easeOut" } },
};

const descriptionHoverVariants = {
  hover: { y: 0, opacity: 1, transition: { duration: 0.3, ease: 'easeInOut' } }
}

export function DashboardCard({ href, onClick, icon: Icon, title, description, imageUrl, className, disabled = false }: DashboardCardProps) {
  const Comp = disabled ? 'div' : href ? Link : 'button';

  return (
    <Comp
        {...(href && !disabled ? { href } : {})}
        {...(onClick && !disabled ? { onClick } : {})}
        className="w-full text-left focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-xl block"
    >
      <motion.div
        whileHover="hover"
        variants={cardHoverVariants}
        className={cn(
          "relative aspect-video w-full overflow-hidden rounded-xl shadow-lg group",
          disabled ? 'cursor-not-allowed' : 'cursor-pointer',
          className
        )}
      >
        <motion.div
          variants={imageHoverVariants}
          className="absolute inset-0"
        >
          <Image src={imageUrl} alt={title} fill className="object-cover" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent" />

        <div className="absolute top-4 left-4">
          <Icon className="h-10 w-10 text-white drop-shadow-lg" />
        </div>
        
        <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
          <h3 className="font-headline text-2xl font-bold drop-shadow-md">{title}</h3>
          <div className="h-6 overflow-hidden">
              <motion.p 
                  initial={{ y: '100%', opacity: 0 }}
                  variants={descriptionHoverVariants}
                  className="text-white/80 text-sm mt-1"
              >
                  {description}
              </motion.p>
          </div>
        </div>
        
        {disabled && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded-xl">
              <span className="font-bold text-lg text-white/80">Próximamente</span>
          </div>
        )}
      </motion.div>
    </Comp>
  );
}
