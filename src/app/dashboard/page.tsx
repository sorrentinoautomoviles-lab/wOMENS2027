
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { MainLayout } from '@/components/main-layout';
import { useCollection, useFirebase, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import { collection, query, where, getDocs, orderBy, limit, doc, writeBatch } from 'firebase/firestore';
import type { GameSession, UserProfile, CommunityMessage, Team } from '@/lib/types';
import { UserCog, Users, BarChart, Swords, UserPlus, MessageSquare, PlusCircle, Zap, Send, Loader2, ShieldAlert, FlaskConical, Trash2 } from 'lucide-react';
import { useAdmin } from '@/hooks/use-admin';
import { useToast } from '@/hooks/use-toast';
import { DashboardButton } from '@/components/dashboard-button';
import { motion, AnimatePresence } from 'framer-motion';
import { useSound } from '@/context/sound-context';
import { getFlag } from '@/lib/countries';
import { useTranslation } from '@/context/translation-context';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { 
    AlertDialog, 
    AlertDialogAction, 
    AlertDialogCancel, 
    AlertDialogContent, 
    AlertDialogDescription, 
    AlertDialogFooter, 
    AlertDialogHeader, 
    AlertDialogTitle 
} from '@/components/ui/alert-dialog';

export default function DashboardPage() {
  const { firestore, user } = useFirebase();
  const { isAdmin } = useAdmin();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { isSoundEnabled, startMusic, stopMusic } = useSound();
  const musicStartedRef = useRef(false);

  const [isPostDialogOpen, setIsPostDialogOpen] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);
  
  // Admin states
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isDeletingGames, setIsDeletingGames] = useState(false);

  useEffect(() => {
    if (isSoundEnabled && !musicStartedRef.current) {
      startMusic('ambient');
      musicStartedRef.current = true;
    } else if (!isSoundEnabled) {
      stopMusic();
      musicStartedRef.current = false;
    }
  }, [isSoundEnabled, startMusic, stopMusic]);

  const gamesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'game_sessions'), where('status', '==', 'waiting'));
  }, [firestore]);
  const { data: games, isLoading: isGamesLoading } = useCollection<GameSession>(gamesQuery);

  const teamsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'user_profiles', user.uid, 'teams');
  }, [firestore, user]);
  const { data: userTeams, isLoading: isTeamsLoading } = useCollection<Team>(teamsQuery);

  const lastUsersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'user_profiles'), orderBy('updatedAt', 'desc'), limit(5));
  }, [firestore]);
  const { data: connectedUsers } = useCollection<UserProfile>(lastUsersQuery);

  const communityMessagesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'community_messages'), orderBy('createdAt', 'desc'), limit(10));
  }, [firestore]);
  const { data: communityMessages } = useCollection<CommunityMessage>(communityMessagesQuery);

  const handlePostMessage = async () => {
    if (!firestore || !user || !messageText.trim()) return;
    setIsPublishing(true);
    try {
        const userProfileRef = await getDocs(query(collection(firestore, 'user_profiles'), where('id', '==', user.uid)));
        const profile = userProfileRef.docs[0]?.data() as UserProfile;

        await addDocumentNonBlocking(collection(firestore, 'community_messages'), {
            userProfileId: user.uid,
            username: profile?.username || 'Guerrera Anónima',
            countryCode: profile?.countryCode || 'OT',
            text: messageText.substring(0, 300),
            createdAt: new Date().toISOString()
        });

        toast({ title: t('common.success'), description: "¡Mensaje publicado!" });
        setMessageText('');
        setIsPostDialogOpen(false);
    } catch (e: any) {
        toast({ variant: "destructive", title: t('common.error'), description: e.message });
    } finally {
        setIsPublishing(false);
    }
  };

  const handleDeleteAllGames = async () => {
    if (!firestore || !isAdmin) return;
    setIsDeletingGames(true);
    try {
        const q = query(collection(firestore, 'game_sessions'));
        const snapshot = await getDocs(q);
        const batch = writeBatch(firestore);
        snapshot.docs.forEach((doc) => {
            batch.delete(doc.ref);
        });
        await batch.commit();
        toast({ title: t('common.success'), description: "Todas las partidas han sido eliminadas." });
        setIsConfirmDeleteOpen(false);
    } catch (e: any) {
        toast({ variant: "destructive", title: t('common.error'), description: e.message });
    } finally {
        setIsDeletingGames(false);
    }
  };

  const hasTeams = !isTeamsLoading && userTeams && userTeams.length > 0;

  const menuItems = [
      { 
          id: 'play-multiplayer', 
          title: t('dashboard.play_multiplayer'), 
          description: t('dashboard.play_multiplayer_desc'), 
          icon: Swords, 
          href: "/game/new",
          disabled: !hasTeams
      },
      { 
          id: 'simple-game', 
          title: hasTeams ? t('dashboard.simple_game') : t('dashboard.play_demo'), 
          description: t('dashboard.simple_game_desc'), 
          icon: Zap, 
          href: "/game/simple-selection" 
      },
      { 
          id: 'teams', 
          title: hasTeams ? t('dashboard.manage_teams') : t('dashboard.create_team_urgent'), 
          description: t('dashboard.manage_teams_desc'), 
          icon: Users, 
          href: "/teams",
          className: !hasTeams && !isTeamsLoading ? "animate-blink-red border-red-600 shadow-[0_0_20px_rgba(239,68,68,0.4)]" : ""
      },
      { id: 'profile', title: t('dashboard.manage_user'), description: t('dashboard.manage_user_desc'), icon: UserCog, href: "/profile" },
      { id: 'rankings', title: t('dashboard.rankings'), description: t('dashboard.rankings_desc'), icon: BarChart, href: "/rankings" },
      { id: 'post-msg', title: t('dashboard.post_message'), description: t('dashboard.post_message_desc'), icon: MessageSquare, onClick: () => setIsPostDialogOpen(true) },
      { id: 'telegram-play', title: "", description: t('dashboard.telegram_desc'), icon: Send, href: "https://t.me/FitnessDivasCardClashWorldChamp", className: "sm:col-span-2 border-yellow-400 bg-yellow-400/10" },
  ];

  const adminItems = [
      { id: 'manage-users', title: "Gestionar Usuarios", description: "Administra el acceso y estado de las jugadoras.", icon: ShieldAlert, href: "/admin/users", className: "border-red-500/30 bg-red-500/5 hover:border-red-500/60" },
      { id: 'manage-players', title: "Laboratorio de Jugadoras", description: "Crea o edita cartas de guerreras rookies.", icon: FlaskConical, href: "/admin/players/new", className: "border-cyan-500/30 bg-cyan-500/5 hover:border-cyan-500/60" },
      { id: 'clear-games', title: "Limpiar Arena", description: "Elimina todas las sesiones de juego activas.", icon: Trash2, onClick: () => setIsConfirmDeleteOpen(true), className: "border-orange-500/30 bg-orange-500/5 hover:border-orange-500/60" },
  ];

  return (
    <MainLayout>
      <div className="space-y-8">
        <header className="relative flex flex-col items-start text-left mb-10">
          <h1 className="flex flex-col items-start gap-1 font-sans relative">
            <span className="text-3xl md:text-5xl font-black text-white uppercase tracking-tight">Womens Card Clash</span>
            <div className="flex items-center gap-3">
               <span className="text-3xl md:text-5xl font-black text-white uppercase tracking-tight">Champions</span>
               <span className="text-4xl md:text-7xl font-black text-cyan-400 drop-shadow-[0_0_20px_rgba(34,211,238,0.7)]">2026</span>
            </div>
          </h1>
          <Badge variant="outline" className="mt-4 text-[10px] border-accent/50 text-accent font-black tracking-widest uppercase">{t('dashboard.title')}</Badge>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {menuItems.map((item) => ( <DashboardButton key={item.id} {...item} /> ))}
        </div>

        {isAdmin && (
            <motion.div 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }} 
                className="space-y-4 mt-12 p-6 rounded-2xl border border-red-500/20 bg-red-500/5"
            >
               <h2 className="text-xl font-black uppercase text-red-500 flex items-center gap-3">
                 <ShieldAlert className="h-6 w-6" /> Herramientas de Administrador
               </h2>
               <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {adminItems.map((item) => ( <DashboardButton key={item.id} {...item} /> ))}
               </div>
            </motion.div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
            <Card className="glass-bezel xl:col-span-7">
                <CardHeader>
                    <CardTitle className="text-2xl text-white">{t('dashboard.available_games')}</CardTitle>
                    <CardDescription>{t('dashboard.available_desc')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('dashboard.host')}</TableHead>
                                <TableHead>{t('dashboard.players')}</TableHead>
                                <TableHead>{t('dashboard.status')}</TableHead>
                                <TableHead className="text-right">{t('dashboard.action')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                        {isGamesLoading && ( <TableRow><TableCell colSpan={4} className="text-center py-8"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /></TableCell></TableRow> )}
                        {games?.map((game) => (
                            <TableRow key={game.id}>
                                <TableCell className="font-medium"><span className="flex items-center gap-2">{getFlag(game.hostCountryCode)} <span className="font-bold">{game.hostUsername}</span></span></TableCell>
                                <TableCell><Badge variant="secondary">{game.playerProfileIds.length} / {game.maxPlayers}</Badge></TableCell>
                                <TableCell><Badge variant={game.status === 'waiting' ? 'default' : 'secondary'}>{game.status}</Badge></TableCell>
                                <TableCell className="text-right"><Link href={`/game/${game.id}`}><Button variant="outline" size="sm">{t('dashboard.join')}</Button></Link></TableCell>
                            </TableRow>
                        ))}
                        {!isGamesLoading && games?.length === 0 && ( <TableRow><TableCell colSpan={4} className="text-center py-12 text-muted-foreground italic">{t('dashboard.no_games')}</TableCell></TableRow> )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <div className="xl:col-span-5 space-y-6">
                <Card className="glass-bezel">
                    <CardHeader><CardTitle className="text-xl text-cyan-400">{t('dashboard.community_wall')}</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        <AnimatePresence mode="popLayout">
                            {communityMessages?.map((msg) => (
                                <motion.div key={msg.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="p-3 rounded-lg bg-white/5 border border-white/10">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs">{getFlag(msg.countryCode)}</span>
                                        <span className="text-[10px] font-black uppercase text-accent">{msg.username}</span>
                                        <span className="text-[8px] text-white/30 ml-auto">{new Date(msg.createdAt).toLocaleTimeString()}</span>
                                    </div>
                                    <p className="text-xs text-white/80 italic">"{msg.text}"</p>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </CardContent>
                </Card>
            </div>
        </div>
      </div>

      <Dialog open={isPostDialogOpen} onOpenChange={setIsPostDialogOpen}>
        <DialogContent className="glass-bezel border-white/10 max-w-sm">
            <DialogHeader>
                <DialogTitle className="text-2xl main-title-3d">{t('dashboard.post_msg_title')}</DialogTitle>
                <DialogDescription className="text-xs text-white/60">{t('dashboard.post_msg_limit')}</DialogDescription>
            </DialogHeader>
            <div className="py-4">
                <Textarea value={messageText} onChange={(e) => setMessageText(e.target.value)} maxLength={300} className="min-h-[120px] bg-black/40 border-white/10" />
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={() => setIsPostDialogOpen(false)} disabled={isPublishing}>{t('common.cancel')}</Button>
                <Button onClick={handlePostMessage} disabled={isPublishing || !messageText.trim()} className="bg-accent text-accent-foreground font-black uppercase">
                    {isPublishing ? t('common.publishing') : t('common.send')}
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isConfirmDeleteOpen} onOpenChange={setIsConfirmDeleteOpen}>
        <AlertDialogContent className="glass-bezel border-red-500/20">
            <AlertDialogHeader>
                <AlertDialogTitle className="main-title-3d text-2xl">¿Borrar todas las partidas?</AlertDialogTitle>
                <AlertDialogDescription className="text-white/60">
                    Esta acción eliminará permanentemente todas las sesiones de juego activas y en curso. No se puede revertir.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel className="glass-bezel-interactive">Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteAllGames} className="bg-destructive text-white" disabled={isDeletingGames}>
                    {isDeletingGames ? "Eliminando..." : "Sí, borrar arena"}
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
