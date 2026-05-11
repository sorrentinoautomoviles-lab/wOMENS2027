'use client';

import { MainLayout } from '@/components/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Home, Upload, Sparkles, ShieldCheck, Coins, AlertCircle, Loader2, Users } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useRef, Suspense } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFirebase, useUser, setDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { ImpactButton } from '@/components/impact-button';
import { useTranslation } from '@/context/translation-context';
import { motion } from 'framer-motion';
import { useAdmin } from '@/hooks/use-admin';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { TeamType, TeamCategory } from '@/lib/types';

const teamFormSchema = z.object({
  name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres.'),
  description: z.string().min(10, 'La descripción debe ser más detallada.').max(300, 'Máximo 300 caracteres.'),
  type: z.enum(['user', 'generic', 'selection']).default('user'),
  category: z.enum(['oro', 'plata', 'bronce', 'A', 'B', 'C', 'D']).default('D'),
  sparringValue: z.coerce.number().min(0).default(200),
});

type TeamFormValues = z.infer<typeof teamFormSchema>;

function NewTeamContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const isGenericRequested = searchParams.get('generic') === 'true';
    
    const { firestore } = useFirebase();
    const { user } = useUser();
    const { isAdmin } = useAdmin();
    const { toast } = useToast();
    const { t } = useTranslation();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const form = useForm<TeamFormValues>({
        resolver: zodResolver(teamFormSchema),
        defaultValues: { 
            name: '', 
            description: '', 
            type: isGenericRequested ? 'generic' : 'user',
            category: 'D',
            sparringValue: 200
        },
    });

    const currentType = form.watch('type');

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
                    setLogoPreview(dataUrl);
                    setLogoDataUrl(dataUrl);
                };
                img.src = e.target?.result as string;
            };
            reader.readAsDataURL(file);
        }
    };
    
    const onSubmit = async (data: TeamFormValues) => {
        if (!user || !firestore) return;
        setIsSubmitting(true);
        try {
            const teamId = doc(collection(firestore, 'temp')).id;
            
            if (data.type !== 'user' && !isAdmin) {
                throw new Error("No tienes permisos para crear equipos oficiales o selecciones.");
            }

            const teamData = {
                id: teamId,
                name: data.name,
                description: data.description,
                virtualCurrency: data.type === 'user' ? 0 : 9999999,
                category: data.type === 'user' ? 'D' : data.category,
                logoUrl: logoDataUrl,
                userProfileId: user.uid,
                type: data.type,
                isGeneric: data.type === 'generic', // compatibility
                sparringValue: data.type === 'user' ? 0 : data.sparringValue,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            const teamRef = doc(firestore, 'user_profiles', user.uid, 'teams', teamId);
            await setDocumentNonBlocking(teamRef, teamData, { merge: false });

            // If it's a machine team, duplicate to public standard_teams collection
            if (data.type !== 'user') {
                const standardRef = doc(firestore, 'standard_teams', teamId);
                await setDocumentNonBlocking(standardRef, teamData, { merge: false });
            }

            toast({ title: t('common.success'), description: `El equipo "${data.name}" ha sido fundado oficialmente.` });
            router.push('/teams');
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error de Fundación', description: error.message });
            setIsSubmitting(false);
        }
    };

  return (
    <MainLayout>
        <div className="max-w-5xl mx-auto space-y-8 pb-12">
            <header className="text-center relative">
                <motion.div animate={{ opacity: [0.1, 0.3, 0.1] }} transition={{ duration: 3, repeat: Infinity }} className="absolute inset-0 bg-accent/10 blur-3xl -z-10 rounded-full" />
                <h1 className="text-4xl md:text-7xl main-title-3d">{t('teams.new_team_title')}</h1>
                <p className="text-muted-foreground mt-4 text-xs md:text-base uppercase font-bold tracking-[0.2em]">{t('teams.new_team_subtitle')}</p>
            </header>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <div className="lg:col-span-8 space-y-6">
                        <Card className="glass-bezel border-white/10 overflow-hidden relative">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-accent/40 to-transparent" />
                            <CardHeader><CardTitle className="text-xl md:text-2xl font-black uppercase text-white flex items-center gap-3"><Sparkles className="text-accent h-6 w-6" /> {t('teams.identity_card')}</CardTitle></CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-2">
                                    <Label htmlFor="name" className="text-[10px] uppercase font-black text-white/60 tracking-widest">{t('teams.team_name')}</Label>
                                    <Input id="name" placeholder="Ej: Las Valkirias de Oro" {...form.register('name')} className="h-12 bg-black/40 border-white/10 text-lg font-bold uppercase focus:ring-accent" />
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                        <Label htmlFor="description" className="text-[10px] uppercase font-black text-white/60 tracking-widest">{t('teams.philosophy')}</Label>
                                        <span className="text-[9px] text-white/30 uppercase font-bold">{form.watch('description')?.length || 0}/300</span>
                                    </div>
                                    <Textarea id="description" maxLength={300} placeholder={t('teams.philosophy_placeholder')} {...form.register('description')} className="bg-black/40 border-white/10 min-h-[140px] text-sm leading-relaxed" />
                                </div>
                            </CardContent>
                        </Card>

                        {isAdmin && (
                            <Card className="glass-bezel border-cyan-500/30">
                                <CardHeader className="flex flex-row items-center justify-between bg-cyan-500/5">
                                    <div className="flex items-center gap-3">
                                        <ShieldCheck className="text-cyan-400 h-6 w-6" />
                                        <div>
                                            <CardTitle className="text-sm font-black uppercase text-cyan-400">Configuración Oficial</CardTitle>
                                            <CardDescription className="text-[10px]">Solo visible para administradores.</CardDescription>
                                        </div>
                                    </div>
                                    <Select value={currentType} onValueChange={(val) => form.setValue('type', val as any)}>
                                        <SelectTrigger className="w-[180px] bg-black/40 border-cyan-500/30 text-cyan-400 font-bold uppercase text-[10px]">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="user">Equipo Usuario</SelectItem>
                                            <SelectItem value="generic">Equipo Academia (Genérico)</SelectItem>
                                            <SelectItem value="selection">Selección Nacional</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </CardHeader>
                                {currentType !== 'user' && (
                                    <CardContent className="pt-6 space-y-6">
                                        <div className="flex items-center gap-4 p-4 bg-cyan-500/5 rounded-xl border border-cyan-500/10">
                                            <AlertCircle className="h-5 w-5 text-cyan-400 shrink-0" />
                                            <p className="text-[10px] text-white/60 italic leading-tight">
                                                {currentType === 'generic' 
                                                    ? 'Este equipo será parte de la academia pública y permitirá duplicar jugadoras ya registradas.'
                                                    : 'Esta selección permite reunir a las mejores jugadoras del mundo, sin restricciones de exclusividad.'}
                                            </p>
                                        </div>
                                        
                                        <div className="grid grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <Label className="text-[10px] uppercase font-black text-cyan-400 flex items-center gap-2"><Coins className="h-3 w-3" /> Recompensa Sparring ($)</Label>
                                                <Input type="number" {...form.register('sparringValue')} className="bg-black/40 border-cyan-500/20 text-cyan-400 font-mono" />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-[10px] uppercase font-black text-cyan-400 flex items-center gap-2">Categoría Manual</Label>
                                                <Select value={form.watch('category')} onValueChange={(v) => form.setValue('category', v as any)}>
                                                    <SelectTrigger className="bg-black/40 border-cyan-500/20 text-white font-bold uppercase text-[10px]">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {['oro', 'plata', 'bronce', 'A', 'B', 'C', 'D'].map(cat => (
                                                            <SelectItem key={cat} value={cat}>{cat.toUpperCase()}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                    </CardContent>
                                )}
                            </Card>
                        )}
                    </div>

                    <div className="lg:col-span-4 space-y-6">
                        <Card className="glass-bezel border-white/10 overflow-hidden group">
                            <CardHeader className="text-center bg-white/5"><CardTitle className="text-xs font-black uppercase tracking-widest">{t('teams.team_shield')}</CardTitle></CardHeader>
                            <CardContent className="p-8 flex flex-col items-center gap-6">
                                <div 
                                    className="relative aspect-square w-48 md:w-56 rounded-2xl overflow-hidden border-2 border-dashed border-white/20 bg-black/60 flex items-center justify-center cursor-pointer group-hover:border-accent/40 transition-all shadow-[inset_0_0_40px_rgba(0,0,0,0.8)]" 
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    {logoPreview ? (
                                        <Image src={logoPreview} alt="Shield Preview" fill className="object-cover transition-transform duration-700 group-hover:scale-110" unoptimized={true} />
                                    ) : (
                                        <div className="flex flex-col items-center gap-3">
                                            <Upload className="h-10 w-10 text-white/20 animate-bounce" />
                                            <span className="text-[10px] font-black uppercase text-white/20 tracking-widest">Subir Identidad</span>
                                        </div>
                                    )}
                                    <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                                </div>
                                <p className="text-[9px] text-center text-white/30 uppercase font-bold tracking-tighter leading-relaxed">
                                    Formatos soportados: JPG, PNG, WEBP.<br/>
                                    Logo cuadrado de alta resolución recomendado.
                                </p>
                            </CardContent>
                        </Card>

                        <div className="p-6 glass-bezel bg-green-500/5 border-green-500/20 rounded-xl">
                            <div className="flex justify-between items-end mb-4">
                                <div>
                                    <p className="text-[10px] uppercase font-black text-green-400/60 mb-1">Capital Inicial</p>
                                    <p className="text-3xl font-black text-green-400 font-mono tracking-tighter">
                                        {currentType === 'user' ? '$0' : 'ILIMITADO'}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] uppercase font-black text-white/30 mb-1">Status</p>
                                    <Badge className="bg-green-600 text-white font-black uppercase text-[10px] h-6 px-3">
                                        CAT {currentType === 'user' ? 'D' : form.watch('category').toUpperCase()}
                                    </Badge>
                                </div>
                            </div>
                            {currentType === 'user' ? (
                                <p className="text-[10px] text-white/40 italic leading-snug">Empiezas desde abajo. Cada victoria aumentará tu capital. Al alcanzar 10k, 20k, 30k... tu legión ascenderá de categoría automáticamente.</p>
                            ) : (
                                <p className="text-[10px] text-white/40 italic leading-snug">Los equipos oficiales no necesitan fondos para fichajes, pero recompensan generosamente a quienes logran vencerlos.</p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col md:flex-row justify-between items-center gap-6 border-t border-white/5 pt-10">
                    <ImpactButton onClick={() => router.back()} icon={ArrowLeft}>{t('common.cancel')}</ImpactButton>
                    <ImpactButton type="submit" disabled={isSubmitting} icon={Sparkles} className="min-w-[300px]">
                        {isSubmitting ? t('common.loading') : t('teams.found_team')}
                    </ImpactButton>
                </div>
            </form>
        </div>
    </MainLayout>
  );
}

export default function NewTeamPage() {
    return (
        <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin h-12 w-12 text-accent" /></div>}>
            <NewTeamContent />
        </Suspense>
    );
}
