'use client';

import { MainLayout } from '@/components/main-layout';
import { PlayerCard } from '@/components/player-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { LoreSection } from '@/components/lore-section';
import { statCategoryNames, statCategories, ValorQueen } from '@/lib/types';
import { notFound, useRouter } from 'next/navigation';
import { StatIcon } from '@/components/icons';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { PlusCircle, ArrowLeft, Home, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useDoc, useFirebase, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { ImpactButton } from '@/components/impact-button';
import { useTranslation } from '@/context/translation-context';

export default function RecruitDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { firestore } = useFirebase();
  const { t } = useTranslation();

  const playerRef = useMemoFirebase(() => {
    if (!firestore || !params.id) return null;
    return doc(firestore, 'jugadoras_rookies', params.id);
  }, [firestore, params.id]);

  const { data: player, isLoading } = useDoc<ValorQueen>(playerRef);

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-16 w-16 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  if (!player) {
    notFound();
  }

  return (
    <MainLayout>
      <div className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 space-y-6">
            <PlayerCard player={player} />
            <Button size="lg" className="w-full">
                <PlusCircle className="mr-2 h-5 w-5" />
                Recruit {player.name}
            </Button>
            </div>
            <div className="lg:col-span-2 space-y-6">
            <Card>
                <CardHeader>
                <CardTitle className="font-headline">Player Statistics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                {statCategories.map((stat) => {
                  const statValue = (player.stats as any)[stat];
                  const score = typeof statValue === 'object' ? Object.values(statValue).reduce((a: any, b: any) => a + b, 0) : statValue;
                  const maxScore = typeof statValue === 'object' ? Object.keys(statValue).length * 10 : 10;
                  
                  return (
                    <div key={stat}>
                      <div className="flex items-center gap-2 mb-1 text-sm text-muted-foreground">
                          <StatIcon category={stat} className="w-4 h-4" />
                          <span>{statCategoryNames[stat]}</span>
                      </div>
                      <div className="flex items-center gap-4">
                          <Progress value={(score / maxScore) * 100} className="h-3" />
                          <span className="font-bold text-lg w-12 text-right">{score}</span>
                      </div>
                    </div>
                  )
                })}
                </CardContent>
            </Card>
            <LoreSection player={player} />
            </div>
        </div>
        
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
