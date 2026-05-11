'use client';

import { useState } from 'react';
import { Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { generateRookiePlayerLore, type GenerateRookiePlayerLoreOutput } from '@/ai/flows/generate-rookie-player-lore';
import type { ValorQueen } from '@/lib/types';

export function LoreSection({ player }: { player: ValorQueen }) {
  const [lore, setLore] = useState<GenerateRookiePlayerLoreOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleGenerateLore = async () => {
    setIsLoading(true);
    try {
      const result = await generateRookiePlayerLore({
        playerName: player.name,
        generalMuscleToneScore: player.stats.muscleTone,
        heightScore: player.stats.height,
        overallScore: player.stats.overall,
      });
      setLore(result);
    } catch (error) {
      console.error("Failed to generate lore:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="font-headline">Player Lore</CardTitle>
        <Button onClick={handleGenerateLore} disabled={isLoading} size="sm">
          <Wand2 className="mr-2 h-4 w-4" />
          {isLoading ? 'Generating...' : 'Generate with AI'}
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-4 w-[200px]" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-[80%]" />
             <Skeleton className="h-4 w-[250px] mt-6" />
            <Skeleton className="h-4 w-full" />
          </div>
        ) : lore ? (
          <div>
            <h4 className="font-bold text-lg font-headline text-primary-foreground/90">Backstory</h4>
            <p className="mt-2 text-muted-foreground whitespace-pre-wrap">{lore.backstory}</p>
            <h4 className="font-bold text-lg font-headline mt-6 text-primary-foreground/90">Flavor Text</h4>
            <blockquote className="mt-2 border-l-2 border-primary pl-4 italic text-muted-foreground">
              {lore.flavorText}
            </blockquote>
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-8">
            <p>No lore has been generated for {player.name}.</p>
            <p className="text-sm">Click the button above to create a unique story!</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
