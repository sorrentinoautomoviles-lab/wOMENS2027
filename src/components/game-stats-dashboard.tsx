'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import type { ValorQueen, JugadoraGameStats } from "@/lib/types"
import { getBattleStatName } from "@/lib/types"
import { cn } from "@/lib/utils";
import { useTranslation } from "@/context/translation-context";

interface GameStatsDashboardProps {
  team: ValorQueen[];
  stats: { [jugadoraId: string]: JugadoraGameStats } | null;
}

export function GameStatsDashboard({ team, stats }: GameStatsDashboardProps) {
  const { t } = useTranslation();
  if (!stats) return null;

  return (
    <Card className="my-8 glass-bezel border-white/10">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">{t('game.quarter_stats')}</CardTitle>
        <CardDescription>{t('game.quarter_desc')}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-white/10">
                <TableHead className="w-[50%] uppercase font-black text-[10px] tracking-widest text-muted-foreground">Jugadora</TableHead>
                <TableHead className="text-center uppercase font-black text-[10px] tracking-widest text-muted-foreground">{t('stats.type')}</TableHead>
                <TableHead className="text-right uppercase font-black text-[10px] tracking-widest text-muted-foreground">{t('game.net_score')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {team.map((player) => {
                const playerStats = stats[player.id];
                if (!playerStats) return null;

                const hasCategoryPoints = Object.keys(playerStats.pointsByCat).length > 0;
                const netScore = playerStats.pointsWon - playerStats.pointsLost;

                return (
                  <TableRow key={player.id} className="border-white/5 hover:bg-white/5 transition-colors">
                    <TableCell className="p-0">
                      <Accordion type="single" collapsible className="w-full" disabled={!hasCategoryPoints}>
                        <AccordionItem value="item-1" className="border-b-0">
                          <AccordionTrigger className="font-bold py-4 px-4 hover:no-underline disabled:opacity-70 disabled:cursor-not-allowed">
                            <span className="truncate uppercase tracking-tight">{player.name}</span>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="px-4 pb-4 pt-2 text-[10px] text-muted-foreground space-y-1">
                              {hasCategoryPoints ? (
                                  Object.entries(playerStats.pointsByCat).map(([cat, points]) => (
                                      <div key={cat} className="flex justify-between border-l-2 border-accent/30 pl-3">
                                          <span className="uppercase font-medium">{getBattleStatName(cat)}:</span>
                                          <span className={cn(
                                              "font-black tabular-nums",
                                              points > 0 && "text-green-500",
                                              points < 0 && "text-red-500",
                                          )}>
                                              {points > 0 ? `+${points}` : points}
                                          </span>
                                      </div>
                                  ))
                              ) : (
                                <p className="italic opacity-50">{t('game.no_points')}</p>
                              )}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    </TableCell>
                    
                    <TableCell className="text-center">
                        <span className="text-[10px] uppercase font-black tracking-tighter text-accent px-3 py-1 rounded-full border border-accent/20 bg-accent/5">
                            {t(`playerClasses.${player.playerClass}`)}
                        </span>
                    </TableCell>
                    
                    <TableCell className={cn(
                        "text-right font-black text-xl tabular-nums pr-6",
                        netScore > 0 && "text-green-400 drop-shadow-[0_0_10px_rgba(74,222,128,0.3)]",
                        netScore < 0 && "text-red-400",
                        netScore === 0 && "text-white/40"
                    )}>
                        {netScore > 0 ? `+${netScore}` : netScore}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
