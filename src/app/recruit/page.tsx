
'use client';

import { MainLayout } from '@/components/main-layout';
import { PlayerCard } from '@/components/player-card';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Home, Loader2, Trash2 } from 'lucide-react';
import { useFirebase, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import type { ValorQueen } from '@/lib/types';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useAdmin } from '@/hooks/use-admin';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ImpactButton } from '@/components/impact-button';
import { useTranslation } from '@/context/translation-context';
import { motion } from 'framer-motion';

export default function RecruitPage() {
  const router = useRouter();
  const { firestore } = useFirebase();
  const { isAdmin } = useAdmin();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [playerToDelete, setPlayerToDelete] = useState<ValorQueen | null>(null);

  const rookiesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'jugadoras_rookies');
  }, [firestore]);

  const { data: firestorePlayers, isLoading } = useCollection<ValorQueen>(rookiesQuery);
  
  const availablePlayers = useMemo(() => {
    return (firestorePlayers || []).filter(p => p.teamId === null);
  }, [firestorePlayers]);

  const confirmDelete = () => {
    if (!playerToDelete || !firestore) return;
    
    const playerDocRef = doc(firestore, 'jugadoras_rookies', playerToDelete.id);
    deleteDocumentNonBlocking(playerDocRef);
    toast({
        title: 'Jugadora Eliminada',
        description: `${playerToDelete.name} ha sido eliminada de la base de datos.`,
    });
    setPlayerToDelete(null);
  };

  return (
    <MainLayout>
      <AlertDialog open={!!playerToDelete} onOpenChange={() => setPlayerToDelete(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                <AlertDialogDescription>
                    Esta acción no se puede deshacer. Se eliminará permanentemente a <strong>{playerToDelete?.name}</strong> de la base de datos.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Sí, eliminar
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="space-y-8">
        <header className="relative">
          <motion.div
            animate={{ 
                scale: [1, 1.2, 1], 
                opacity: [0.2, 0.4, 0.2],
                filter: ["blur(20px)", "blur(35px)", "blur(20px)"]
            }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0 bg-yellow-400/30 -z-10 rounded-full w-full max-w-lg"
          />
          <h1 className="text-4xl md:text-6xl main-title-3d">Recruit Rookies</h1>
          <p className="text-muted-foreground mt-2">Discover and hire the next generation of Valor Queens.</p>
        </header>

        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {availablePlayers.length > 0 ? (
              availablePlayers.map((player) => (
                <div key={player.id} className="player-card-container">
                  <PlayerCard 
                    player={player}
                    onAction={(
                        <Link href={`/recruit/${player.id}`} className="w-full">
                            <Button size="lg" className="w-full">Ver Detalles y Reclutar</Button>
                        </Link>
                    )}
                  />
                  {isAdmin && (
                    <div className="flex gap-1 mt-2">
                        <Button variant="destructive" size="sm" className="w-full" onClick={() => setPlayerToDelete(player)}>
                            <Trash2 className="h-3 w-3" />
                        </Button>
                    </div>
                  )}
                </div>
              ))
            ) : (
                <div className="col-span-full text-center py-12">
                    <h3 className="font-semibold text-lg">No Rookie Queens Available</h3>
                    <p className="text-muted-foreground mt-2">All players have been recruited.</p>
                </div>
            )}
          </div>
        )}
        
        <div className="mt-12 flex flex-col md:flex-row justify-between items-center gap-6 border-t border-white/5 pt-8">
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

