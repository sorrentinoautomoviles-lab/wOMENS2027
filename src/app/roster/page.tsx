'use client';

import { MainLayout } from '@/components/main-layout';
import { PlayerCard } from '@/components/player-card';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { rookieQueens } from '@/lib/data';
import { Coins, PlusCircle, ArrowLeft, Home } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

export default function RosterPage() {
    const router = useRouter();
    const myTeam = rookieQueens.slice(0, 10);
    const starters = myTeam.slice(0, 5);
    const substitutes = myTeam.slice(5, 10);

  return (
    <MainLayout>
      <div className="space-y-8">
        <header className="flex justify-between items-start">
            <div>
                <h1 className="text-3xl md:text-4xl font-headline font-bold">My Roster</h1>
                <p className="text-muted-foreground mt-2">Manage your team of champions.</p>
            </div>
            <div className="flex items-center gap-4">
              <Card className="bg-primary/10">
                  <CardHeader className="flex-row items-center gap-4 p-3">
                      <Coins className="w-8 h-8 text-primary" />
                      <div>
                          <CardTitle className="text-2xl font-bold">25,000</CardTitle>
                          <p className="text-sm text-muted-foreground">Team Funds</p>
                      </div>
                  </CardHeader>
              </Card>
            </div>
        </header>

        <section>
          <h2 className="text-2xl font-headline font-semibold">Starting Lineup</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mt-4">
            {starters.map((player) => (
              <PlayerCard key={player.id} player={player} />
            ))}
          </div>
        </section>

        <Separator />

        <section>
          <h2 className="text-2xl font-headline font-semibold">Substitutes</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mt-4">
            {substitutes.map((player) => (
              <PlayerCard key={player.id} player={player} className="opacity-70" />
            ))}
          </div>
        </section>
        <div className="mt-8 flex justify-between w-full">
            <Button variant="ghost" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver a la página anterior
            </Button>
            <Link href="/dashboard">
                <Button variant="outline">
                    <Home className="mr-2 h-4 w-4"/>
                    Volver al Menú Principal
                </Button>
            </Link>
        </div>
      </div>
    </MainLayout>
  );
}
