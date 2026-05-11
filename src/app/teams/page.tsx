'use client';

import { MainLayout } from '@/components/main-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { PlusCircle, ListChecks, Loader2, ArrowLeft, Home, User, Trash2, ShieldCheck, AlertCircle, Pencil, Trophy, Coins, Zap, Save, Upload } from 'lucide-react';
import Link from 'next/link';
import { useFirebase, useUser, useCollection, useMemoFirebase, deleteDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, doc, collectionGroup } from 'firebase/firestore';
import type { Team } from '@/lib/types';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ImpactButton } from '@/components/impact-button';
import { useTranslation } from '@/context/translation-context';
import { motion, AnimatePresence } from 'framer-motion';
import { useAdmin } from '@/hooks/use-admin';
import { useState, useRef } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

function SparringCoin({ value }: { value: number }) {
    return (
        <div className="flex flex-col items-center gap-1 group">
            <span className="text-[7px] font-black uppercase text-accent/60 tracking-tighter">Si le ganas recibís</span>
            <motion.div 
                animate={{ rotateY: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                className="relative w-10 h-10 flex items-center justify-center"
            >
                <div className="absolute inset-0 bg-yellow-500 rounded-full border-2 border-yellow-200 shadow-[0_0_15px_rgba(234,179,8,0.5)]" />
                <div className="absolute inset-1 rounded-full border border-yellow-100/30 border-dashed" />
                <span className="relative z-10 text-[9px] font-black text-black">${value}</span>
            </motion.div>
        </div>
    );
}

export default function TeamsPage() {
  const router = useRouter();
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { isAdmin } = useAdmin();
  const { t } = useTranslation();
  const { toast } = useToast();
  
  const [teamToDelete, setTeamToDelete] = useState<Team | null>(null);
  const [teamToEdit, setTeamToEdit] = useState<Team | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editPreview, setEditPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const teamsQuery = useMemoFirebase(() => {
      if (!firestore || !user) return null;
      if (isAdmin) return collectionGroup(firestore, 'teams');
      return query(collection(firestore, 'user_profiles', user.uid, 'teams'));
  }, [firestore, user, isAdmin]);

  const { data: teams, isLoading: areTeamsLoading } = useCollection<Team>(teamsQuery);

  const handleEditClick = (e: React.MouseEvent, team: Team) => {
    e.preventDefault();
    e.stopPropagation();
    setTeamToEdit(team);
    setEditPreview(team.logoUrl || null);
  };

  const handleDeleteTeam = (e: React.MouseEvent, team: Team) => {
      e.preventDefault();
      e.stopPropagation();
      setTeamToDelete(team);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new window.Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_SIZE = 512;
                let width = img.width;
                let height = img.height;
                if (width > height) {
                    if (width > MAX_SIZE) {
                        height *= MAX_SIZE / width;
                        width = MAX_SIZE;
                    }
                } else {
                    if (height > MAX_SIZE) {
                        width *= MAX_SIZE / height;
                        height = MAX_SIZE;
                    }
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx?.drawImage(img, 0, 0, width, height);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                setEditPreview(dataUrl);
            };
            img.src = e.target?.result as string;
        };
        reader.readAsDataURL(file);
    }
  };

  const handleUpdateTeam = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!teamToEdit || !firestore) return;
      setIsUpdating(true);

      const formData = new FormData(e.currentTarget);
      const name = formData.get('name') as string;
      const description = formData.get('description') as string;

      try {
          const teamRef = doc(firestore, 'user_profiles', teamToEdit.userProfileId, 'teams', teamToEdit.id);
          await updateDocumentNonBlocking(teamRef, {
              name,
              description,
              logoUrl: editPreview,
              updatedAt: new Date().toISOString()
          });

          if (teamToEdit.isGeneric) {
              const standardRef = doc(firestore, 'standard_teams', teamToEdit.id);
              await updateDocumentNonBlocking(standardRef, { name, description, logoUrl: editPreview });
          }

          toast({ title: t('common.success'), description: "Datos actualizados." });
          setTeamToEdit(null);
      } catch (e: any) {
          toast({ variant: 'destructive', title: 'Error', description: e.message });
      } finally {
          setIsUpdating(false);
      }
  };

  const confirmDelete = () => {
      if (!teamToDelete || !firestore) return;
      const teamRef = doc(firestore, 'user_profiles', teamToDelete.userProfileId, 'teams', teamToDelete.id);
      deleteDocumentNonBlocking(teamRef);
      if (teamToDelete.isGeneric) {
          const standardRef = doc(firestore, 'standard_teams', teamToDelete.id);
          deleteDocumentNonBlocking(standardRef);
      }
      setTeamToDelete(null);
      toast({ title: t('common.success'), description: "Equipo disuelto." });
  };

  return (
    <MainLayout>
      <AlertDialog open={!!teamToDelete} onOpenChange={() => setTeamToDelete(null)}>
        <AlertDialogContent className="glass-bezel">
            <AlertDialogHeader>
                <AlertDialogTitle className="main-title-3d text-2xl flex items-center gap-2">
                    <AlertCircle className="text-destructive" /> {t('common.confirm')}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-white/60">
                    Estás a punto de disolver el equipo <strong>{teamToDelete?.name}</strong>. Esta acción eliminará permanentemente su registro.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel className="glass-bezel-interactive">{t('common.cancel')}</AlertDialogCancel>
                <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-white hover:bg-destructive/80">
                    {t('common.yes_delete')}
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!teamToEdit} onOpenChange={() => setTeamToEdit(null)}>
          <DialogContent className="glass-bezel max-w-lg border-white/10">
              <DialogHeader>
                  <DialogTitle className="main-title-3d text-2xl">Editar Identidad</DialogTitle>
                  <DialogDescription className="text-white/40">Actualiza el nombre, descripción o escudo de tu legión.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleUpdateTeam} className="space-y-6 py-4">
                  <div className="flex flex-col items-center gap-4 mb-4">
                      <div 
                        className="relative aspect-square w-24 rounded-xl border-2 border-dashed border-white/20 overflow-hidden cursor-pointer hover:border-accent transition-all bg-black/40"
                        onClick={() => fileInputRef.current?.click()}
                      >
                          {editPreview ? <Image src={editPreview} alt="Logo" fill className="object-cover" /> : <Upload className="m-auto h-8 w-8 text-white/20" />}
                          <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
                      </div>
                      <Label className="text-[10px] uppercase font-black text-accent tracking-widest">Cambiar Escudo</Label>
                  </div>
                  <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-bold text-white/60">Nombre del Equipo</Label>
                      <Input name="name" defaultValue={teamToEdit?.name} className="bg-white/5 border-white/10" required />
                  </div>
                  <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-bold text-white/60">Filosofía</Label>
                      <Textarea name="description" defaultValue={teamToEdit?.description} className="bg-white/5 border-white/10 min-h-[100px]" required />
                  </div>
                  <DialogFooter className="gap-2">
                      <Button type="button" variant="ghost" onClick={() => setTeamToEdit(null)}>Cancelar</Button>
                      <Button type="submit" disabled={isUpdating} className="bg-accent text-accent-foreground font-black uppercase">
                          {isUpdating ? <Loader2 className="animate-spin h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />}
                          Guardar Cambios
                      </Button>
                  </DialogFooter>
              </form>
          </DialogContent>
      </Dialog>

      <div className="w-full max-w-[1400px] mx-auto space-y-6 md:space-y-8 pb-20 overflow-x-hidden">
        <header className="relative flex flex-col items-center text-center py-4 md:py-8">
          <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.3, 0.1] }} transition={{ duration: 5, repeat: Infinity }} className="absolute inset-0 bg-yellow-400/20 -z-10 rounded-full blur-[50px]" />
          <h1 className="text-4xl md:text-7xl main-title-3d">
              {isAdmin ? "Central de Escuadrones" : t('teams.title')}
          </h1>
          <p className="text-muted-foreground mt-2 max-w-2xl text-xs md:text-base">
              {isAdmin ? "Gestión global de academias y equipos de la Super League." : t('teams.subtitle')}
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 order-2 lg:order-1">
                 <Card className="glass-bezel border-white/5 overflow-hidden">
                    <CardHeader className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white/5 p-6">
                        <div className="text-center sm:text-left">
                            <CardTitle className="text-white text-xl md:text-2xl uppercase font-black">{isAdmin ? "Catálogo Global" : t('teams.my_teams')}</CardTitle>
                        </div>
                        <Link href="/teams/new">
                            <Button className="glass-bezel-interactive bg-accent text-accent-foreground font-black uppercase text-xs">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                {t('teams.create_team')}
                            </Button>
                        </Link>
                    </CardHeader>
                    <CardContent className="p-4 md:p-6">
                        {areTeamsLoading ? (
                             <div className="flex flex-col justify-center items-center h-60 gap-4">
                                <Loader2 className="h-12 w-12 animate-spin text-accent" />
                                <p className="text-accent font-black uppercase tracking-[0.3em] text-[10px] animate-pulse">Sincronizando...</p>
                             </div>
                        ) : teams && teams.length > 0 ? (
                        <div className="grid grid-cols-1 gap-4">
                            {teams.map(team => (
                            <motion.div key={team.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="relative group overflow-hidden rounded-xl border border-white/10 bg-black/40 hover:bg-white/5 hover:border-accent/40 transition-all shadow-xl">
                                <div className="flex flex-col sm:flex-row items-center gap-4 p-4 md:p-5">
                                    {/* Link covers the content part but NOT the actions */}
                                    <Link href={`/teams/${team.id}?owner=${team.userProfileId}`} className="flex-1 flex items-center gap-4 min-w-0 group/link">
                                        <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
                                            <div className="aspect-square w-16 md:w-20 bg-muted rounded-xl flex items-center justify-center relative overflow-hidden border-2 border-white/10 group-hover/link:border-accent/40 transition-colors">
                                                {team.logoUrl ? <Image src={team.logoUrl} alt="" fill className="object-cover" /> : <Trophy className="h-8 w-8 text-white/10" />}
                                            </div>
                                            <Badge className="bg-black/60 border-accent/20 text-[9px] font-black uppercase text-accent h-4 px-2">CAT {team.category || 'D'}</Badge>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="font-black text-lg md:text-2xl text-white group-hover/link:text-accent transition-colors uppercase truncate">{team.name}</p>
                                                {team.isGeneric && <Badge className="bg-cyan-600/90 text-white font-black uppercase text-[8px] tracking-widest px-2 h-5 border border-cyan-400/50">OFICIAL</Badge>}
                                            </div>
                                            <div className="flex items-center gap-3 mt-1.5 text-white/40 text-[10px] font-bold uppercase">
                                                <User className="h-3 w-3 text-accent"/> {team.userProfileId === user?.uid ? "Tu Legión" : "Ver Propietaria"}
                                            </div>
                                        </div>
                                    </Link>

                                    <div className="flex items-center gap-6 flex-shrink-0">
                                        {team.isGeneric && team.sparringValue && <SparringCoin value={team.sparringValue} />}
                                        <div className="text-right">
                                            <p className="text-[9px] uppercase font-black text-white/30 mb-1">{team.isGeneric ? 'ACADEMIA' : t('common.funds')}</p>
                                            <p className="font-black text-green-400 font-mono text-xl md:text-2xl">{team.isGeneric ? '∞' : `$${new Intl.NumberFormat().format(team.virtualCurrency)}`}</p>
                                        </div>
                                        <div className="flex gap-2 relative z-20">
                                            <Button 
                                                variant="ghost" 
                                                size="icon" 
                                                className="h-10 w-10 text-white/40 hover:text-accent hover:bg-accent/10"
                                                onClick={(e) => handleEditClick(e, team)}
                                            >
                                                <Pencil className="h-5 w-5" />
                                            </Button>
                                            {(isAdmin || team.userProfileId === user?.uid) && (
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="h-10 w-10 text-white/40 hover:text-destructive hover:bg-destructive/10"
                                                    onClick={(e) => handleDeleteTeam(e, team)}
                                                >
                                                    <Trash2 className="h-5 w-5" />
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                            ))}
                        </div>
                        ) : (
                            <div className="text-center py-20 bg-white/5 rounded-xl border border-dashed border-white/10">
                                <Trophy className="h-16 w-16 text-white/10 mx-auto mb-4" />
                                <h3 className="font-headline text-2xl text-white font-bold">{t('teams.no_teams_yet')}</h3>
                                <Link href="/teams/new" className="mt-8 inline-block"><ImpactButton>{t('teams.create_first')}</ImpactButton></Link>
                            </div>
                        )}
                    </CardContent>
                 </Card>
            </div>
            <div className="lg:col-span-4 space-y-6 order-1 lg:order-2">
                <Card className="glass-bezel border-primary/20 p-8 text-center relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent pointer-events-none" />
                    <div className="relative mb-6 mx-auto h-20 w-20 bg-black/40 rounded-full border-2 border-primary flex items-center justify-center shadow-2xl">
                        <ListChecks className="h-10 w-10 text-primary" />
                    </div>
                    <CardTitle className="font-headline text-3xl text-white">{t('teams.main_team_title')}</CardTitle>
                    <CardDescription className="mt-2 text-xs uppercase font-bold text-primary/60">{t('teams.main_team_desc')}</CardDescription>
                    <div className="w-full h-px bg-white/10 my-6" />
                    <Button disabled variant="outline" className="h-12 w-full rounded-full border-white/10 text-white/40 uppercase font-black tracking-widest text-[10px]">{t('teams.upcoming')}</Button>
                </Card>
                {isAdmin && (
                    <Card className="glass-bezel border-cyan-500/30 p-4 space-y-3">
                        <div className="flex items-center gap-3 bg-cyan-500/5 p-2 rounded-lg"><ShieldCheck className="h-5 w-5 text-cyan-400" /><CardTitle className="text-xs font-black uppercase text-cyan-400 tracking-widest">Panel Admin</CardTitle></div>
                        <p className="text-[10px] text-white/50 italic">Crea equipos genéricos para la academia con recompensas sparring.</p>
                        <Link href="/teams/new?generic=true" className="block"><Button variant="outline" className="w-full border-cyan-500/20 text-cyan-400 hover:bg-cyan-500/10 h-10 font-bold uppercase text-[10px]">CREAR EQUIPO GENÉRICO</Button></Link>
                    </Card>
                )}
            </div>
        </div>
        <div className="mt-12 flex flex-col md:flex-row justify-between items-center gap-6 border-t border-white/5 pt-8">
            <ImpactButton onClick={() => router.back()} icon={ArrowLeft}>{t('common.back_prev')}</ImpactButton>
            <ImpactButton href="/dashboard" icon={Home}>{t('common.main_menu')}</ImpactButton>
        </div>
      </div>
    </MainLayout>
  );
}
