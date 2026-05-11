'use client';

import { MainLayout } from '@/components/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { ArrowLeft, Home, Upload, Loader2, Star, Pencil, Trash2, Zap, Trophy, PlusCircle, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useRef, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useFirebase, useUser, setDocumentNonBlocking, useCollection, useMemoFirebase, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import type { PlayerClass, ValorQueen, ValorQueenStats, ComplexStatCategory, SimpleStatCategory, StatCategory } from '@/lib/types';
import { statCategoryNames, playerClassNames, subStatConfig, subStatCategoryNames, calculateOverallScore, calculateEnergy, getStatScore } from '@/lib/types';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { PlayerCard } from '@/components/player-card';
import { cn } from '@/lib/utils';
import { useAdmin } from '@/hooks/use-admin';
import { ImpactButton } from '@/components/impact-button';
import { useTranslation } from '@/context/translation-context';
import { motion } from 'framer-motion';
import { countries } from '@/lib/countries';

const BANNER_URL = "/banner-1.jpg";
const FALLBACK_BANNER = "https://storage.googleapis.com/firebasestudio-91834.appspot.com/studio-9183488477/1740263229605-v.jpg";

const playerClasses: PlayerClass[] = ['cisgenero', 'trans', 'modelo_fitness', 'fisiculturista', 'deportista', 'famosa', 'otra'];

const complexStatKeys: ComplexStatCategory[] = ['muscleTone', 'glutes', 'piernas', 'bustGeneral', 'extremeCurves'];
const simpleStatKeys: (keyof ValorQueenStats)[] = ['face', 'bustSize', 'femininity']; 

const formSchema = z.object({
  name: z.string().min(2, { message: 'El nombre debe tener al menos 2 caracteres.' }),
  age: z.coerce.number().min(16, { message: 'La edad debe ser al menos 16.' }),
  country: z.string().min(1, { message: 'Debes seleccionar un país.' }),
  playerClass: z.enum(playerClasses, { required_error: 'Debes seleccionar una clase.' }),
  cost: z.coerce.number().min(0, { message: 'El coste no puede ser negativo.' }),
  heightCm: z.coerce.number().min(155).max(195),
  
  face: z.array(z.number().min(1).max(10)),
  bustSize: z.array(z.number().min(1).max(10)),
  femininity: z.array(z.number().min(1).max(6)),

  piernas: z.object({
    largo: z.number().min(1).max(3),
    tonicidad: z.number().min(1).max(4),
    forma: z.number().min(1).max(3),
  }),
  glutes: z.object({
    tamaño: z.number().min(1).max(4),
    forma: z.number().min(1).max(3),
    tonicidad: z.number().min(1).max(3),
  }),
  muscleTone: z.object({
    abdomen: z.number().min(1).max(4),
    brazos: z.number().min(1).max(3),
    piernas: z.number().min(1).max(3),
  }),
  bustGeneral: z.object({
    tamaño: z.number().min(1).max(6),
    forma: z.number().min(1).max(4),
  }),
  extremeCurves: z.object({
    ancho_de_caderas: z.number().min(1).max(4),
    tamaño_de_cintura: z.number().min(1).max(3),
    tren_superior: z.number().min(1).max(3),
  }),
});

type NewPlayerFormValues = z.infer<typeof formSchema>;

export default function NewPlayerAdminPage() {
    const router = useRouter();
    const { firestore } = useFirebase();
    const { user } = useUser();
    const { toast } = useToast();
    const { t } = useTranslation();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(photoPreview);
    const fileInputRef = useRef<HTMLInputElement>(null);
    
    const [playerToEdit, setPlayerToEdit] = useState<ValorQueen | null>(null);
    const [playerToDelete, setPlayerToDelete] = useState<ValorQueen | null>(null);
    const { isAdmin } = useAdmin();

    const form = useForm<NewPlayerFormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: '',
            age: 18,
            country: '',
            cost: 10000,
            heightCm: 170,
            face: [5],
            bustSize: [5],
            femininity: [3],
            piernas: { largo: 1, tonicidad: 2, forma: 1 },
            glutes: { tamaño: 2, forma: 1, tonicidad: 1 },
            muscleTone: { abdomen: 2, brazos: 1, piernas: 1 },
            bustGeneral: { tamaño: 3, forma: 2 },
            extremeCurves: { ancho_de_caderas: 2, tamaño_de_cintura: 1, tren_superior: 1 },
        },
    });

    const rookiesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'jugadoras_rookies');
    }, [firestore]);

    const { data: allPlayers, isLoading: arePlayersLoading } = useCollection<ValorQueen>(rookiesQuery);

    const watchedValues = form.watch();

    const calculatedHeightScore = useMemo(() => {
        const height = Number(watchedValues.heightCm);
        const score = 10 - Math.floor(Math.abs(180 - height) / 3);
        return Math.max(1, Math.min(10, score));
    }, [watchedValues.heightCm]);

    const currentStats = useMemo(() => {
        return {
            face: watchedValues.face?.[0] ?? 5,
            bustSize: watchedValues.bustSize?.[0] ?? 5,
            femininity: watchedValues.femininity?.[0] ?? 3,
            height: calculatedHeightScore,
            piernas: watchedValues.piernas,
            glutes: watchedValues.glutes,
            muscleTone: watchedValues.muscleTone,
            bustGeneral: watchedValues.bustGeneral,
            extremeCurves: watchedValues.extremeCurves,
        } as ValorQueenStats;
    }, [watchedValues, calculatedHeightScore]);

    const overallScore = useMemo(() => calculateOverallScore(currentStats), [currentStats]);
    const energy = useMemo(() => calculateEnergy(currentStats), [currentStats]);

    const previewPlayer = useMemo((): ValorQueen => {
        return {
            id: playerToEdit?.id || 'preview',
            name: watchedValues.name || 'Nueva Guerrera',
            age: watchedValues.age || 18,
            country: watchedValues.country || 'Origen',
            playerClass: watchedValues.playerClass || 'otra',
            cost: watchedValues.cost || 0,
            baseCost: playerToEdit?.baseCost || watchedValues.cost || 0,
            heightCm: watchedValues.heightCm || 170,
            imageUrl: photoPreview || '',
            stats: currentStats,
        };
    }, [watchedValues, currentStats, photoPreview, playerToEdit]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new window.Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const MAX_SIZE = 800; // Un poco más grande para las cartas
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
                    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
                    setPhotoPreview(dataUrl);
                    setPhotoDataUrl(dataUrl);
                };
                img.src = e.target?.result as string;
            };
            reader.readAsDataURL(file);
        }
    };
    
    const onSubmit = async (values: NewPlayerFormValues) => {
        if (!user || !firestore) return;
        if (!photoDataUrl) {
            toast({ variant: 'destructive', title: 'Error', description: 'Debes subir una foto.' });
            return;
        }

        setIsSubmitting(true);
        try {
            const finalCost = values.cost === 0 ? 0 : Math.max(200, values.cost);

            const playerData = {
                name: values.name,
                age: values.age,
                country: values.country,
                playerClass: values.playerClass,
                cost: finalCost,
                baseCost: playerToEdit?.baseCost || finalCost,
                heightCm: values.heightCm,
                imageUrl: photoDataUrl,
                teamId: playerToEdit?.teamId || null,
                stats: {
                    ...currentStats,
                    face: values.face[0],
                    bustSize: values.bustSize[0],
                    femininity: values.femininity[0],
                    height: calculatedHeightScore
                }
            };
            
            if (playerToEdit) {
                updateDocumentNonBlocking(doc(firestore, 'jugadoras_rookies', playerToEdit.id), playerData);
                toast({ title: '¡Actualizada!', description: `${values.name} ha sido guardada.` });
            } else {
                const rookiesCol = collection(firestore, 'jugadoras_rookies');
                const newPlayerRef = doc(rookiesCol);
                setDocumentNonBlocking(newPlayerRef, { ...playerData, id: newPlayerRef.id }, { merge: false });
                toast({ title: '¡Creada!', description: `${values.name} añadida al inventario.` });
            }
            
            form.reset();
            setPhotoPreview(null);
            setPhotoDataUrl(null);
            setPlayerToEdit(null);
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error de Guardado', description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const handleEditClick = (player: ValorQueen) => {
        setPlayerToEdit(player);
        form.reset({
            name: player.name,
            age: player.age,
            country: player.country,
            playerClass: player.playerClass,
            cost: player.cost,
            heightCm: player.heightCm,
            face: [player.stats.face],
            bustSize: [player.stats.bustSize],
            femininity: [player.stats.femininity],
            piernas: player.stats.piernas,
            glutes: player.stats.glutes,
            muscleTone: player.stats.muscleTone,
            bustGeneral: player.stats.bustGeneral,
            extremeCurves: player.stats.extremeCurves,
        });
        setPhotoPreview(player.imageUrl);
        setPhotoDataUrl(player.imageUrl);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

  return (
    <MainLayout>
        <AlertDialog open={!!playerToDelete} onOpenChange={() => setPlayerToDelete(null)}>
            <AlertDialogContent className="glass-bezel">
                <AlertDialogHeader>
                    <AlertDialogTitle className="main-title-3d text-2xl">¿Eliminar permanentemente?</AlertDialogTitle>
                    <AlertDialogDescription className="text-white/60">
                        Esta acción borrará a {playerToDelete?.name} de la base de datos de forma irreversible.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel className="glass-bezel-interactive">Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={() => { deleteDocumentNonBlocking(doc(firestore!, 'jugadoras_rookies', playerToDelete!.id)); setPlayerToDelete(null); }} className="bg-destructive text-white">Confirmar</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

        <div className="w-full max-w-[1400px] mx-auto space-y-6 pb-24 overflow-x-hidden relative">
            <header className="flex flex-col items-center text-center gap-6 border-b border-white/5 pb-8">
                <div className="relative">
                    <motion.div
                        animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0.8, 0.4] }}
                        transition={{ duration: 3, repeat: Infinity }}
                        className="absolute inset-0 bg-yellow-400/40 -z-10 blur-3xl rounded-full"
                    />
                    <h1 className="text-4xl md:text-7xl main-title-3d">Laboratorio de Jugadoras</h1>
                </div>
                
                <div className="relative group w-full max-w-4xl overflow-hidden rounded-xl border border-blue-500/50 shadow-[0_0_40px_rgba(59,130,246,0.4)]">
                    <img 
                        src={BANNER_URL} 
                        onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK_BANNER }}
                        alt="Super League Banner" 
                        className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <motion.div 
                        animate={{ opacity: [0.2, 0.5, 0.2] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute inset-0 bg-blue-500/20 pointer-events-none mix-blend-overlay" 
                    />
                    <div className="absolute inset-0 ring-4 ring-inset ring-blue-500/30 pointer-events-none" />
                </div>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-8 order-2 lg:order-1">
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                            <Card className="glass-bezel">
                                <CardHeader><CardTitle className="main-title-3d text-xl flex items-center gap-3">Expediente Personal</CardTitle></CardHeader>
                                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-4">
                                        <FormField control={form.control} name="name" render={({ field }) => ( <FormItem><FormLabel>Nombre de Combate</FormLabel><FormControl><Input placeholder="Athena" {...field} /></FormControl><FormMessage /></FormItem> )} />
                                        <div className="grid grid-cols-2 gap-4">
                                            <FormField control={form.control} name="age" render={({ field }) => ( <FormItem><FormLabel>Edad</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem> )} />
                                            <FormField control={form.control} name="country" render={({ field }) => ( 
                                                <FormItem><FormLabel>País</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="..." /></SelectTrigger></FormControl><SelectContent>{countries.map(c => <SelectItem key={c.code} value={c.name}>{c.flag} {c.name}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>
                                            )} />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <FormField control={form.control} name="playerClass" render={({ field }) => ( <FormItem><FormLabel>Clase</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="..." /></SelectTrigger></FormControl><SelectContent>{playerClasses.map(pc => <SelectItem key={pc} value={pc}>{playerClassNames[pc]}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                                            <FormField control={form.control} name="heightCm" render={({ field }) => ( <FormItem><FormLabel>Estatura (cm)</FormLabel><FormControl><Input type="number" min={155} max={195} {...field} /></FormControl><FormMessage /></FormItem> )} />
                                        </div>
                                        <FormField control={form.control} name="cost" render={({ field }) => ( <FormItem><FormLabel>Valor ($) - 0 para Gratis, Min 200 para Élite</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem> )} />
                                    </div>
                                    <div className="space-y-4">
                                        <Label>Fotografía (Optimizada para IA)</Label>
                                        <div className="relative aspect-[3/4] w-full bg-black/40 rounded-xl border-2 border-dashed border-white/10 flex flex-col items-center justify-center cursor-pointer overflow-hidden" onClick={() => fileInputRef.current?.click()}>
                                            {photoPreview ? <Image src={photoPreview} alt="Preview" fill className="object-cover" unoptimized={true} /> : <Upload className="h-10 w-10 text-white/20" />}
                                            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                                        </div>
                                        <p className="text-[10px] text-white/40 italic text-center">Las imágenes pesadas de IA se comprimen automáticamente para garantizar el guardado.</p>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="glass-bezel">
                                <CardHeader><CardTitle className="main-title-3d text-xl">Calibración de Atributos</CardTitle></CardHeader>
                                <CardContent className="space-y-8">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {complexStatKeys.map((statKey) => (
                                            <div key={statKey} className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-4">
                                                <div className="flex justify-between items-center">
                                                    <Label className="uppercase font-black text-xs text-accent">{statCategoryNames[statKey]}</Label>
                                                    <span className="text-2xl font-black">{getStatScore(watchedValues[statKey])}</span>
                                                </div>
                                                <div className="space-y-3">
                                                    {Object.entries(subStatConfig[statKey]).map(([subKey, max]) => (
                                                        <FormField key={subKey} control={form.control} name={`${statKey}.${subKey}` as any} render={({ field }) => (
                                                            <div className="flex items-center justify-between gap-4">
                                                                <span className="text-[10px] text-white/50 uppercase">{subStatCategoryNames[statKey][subKey]}</span>
                                                                <div className="flex gap-1">
                                                                    {Array.from({ length: max }, (_, i) => i + 1).map((num) => (
                                                                        <Button key={num} type="button" size="sm" variant={field.value === num ? 'default' : 'outline'} className="h-6 w-6 p-0 text-[10px]" onClick={() => field.onChange(num)}>{num}</Button>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )} />
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                        <div className="space-y-6">
                                            {simpleStatKeys.map(key => {
                                                const maxVal = key === 'femininity' ? 6 : 10;
                                                return (
                                                    <FormField key={key} control={form.control} name={key as any} render={({ field }) => (
                                                        <div className="p-4 rounded-xl bg-black/40 border border-white/5 flex justify-between items-center">
                                                            <Label className="uppercase font-black text-xs text-primary">{statCategoryNames[key as StatCategory]}</Label>
                                                            <div className="flex gap-1 overflow-x-auto max-w-[200px] p-1">
                                                                {Array.from({ length: maxVal }, (_, i) => i + 1).map(num => (
                                                                    <Button key={num} type="button" size="sm" variant={(field.value?.[0] ?? 0) === num ? 'default' : 'outline'} className="h-6 min-w-[24px] p-0 text-[10px]" onClick={() => field.onChange([num])}>{num}</Button>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )} />
                                                )
                                            })}
                                            <div className="p-6 rounded-xl bg-primary/10 border border-primary/20 flex justify-between items-center shadow-[0_0_20px_rgba(var(--primary),0.1)]">
                                                <div><p className="text-[10px] font-black uppercase text-white/50">Overall Power</p><p className="text-4xl font-black text-accent fire-entry-text">{overallScore}</p></div>
                                                <div className="text-right"><p className="text-[10px] font-black uppercase text-white/50">Energy Gauge</p><p className="text-3xl font-black text-white">{energy}</p></div>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                                <CardFooter className="justify-end">
                                    <ImpactButton type="submit" disabled={isSubmitting}>
                                        {isSubmitting ? 'Procesando...' : playerToEdit ? 'Actualizar Jugadora' : 'Crear Campeona'}
                                    </ImpactButton>
                                </CardFooter>
                            </Card>
                        </form>
                    </Form>
                </div>

                <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-6 order-1 lg:order-2">
                    <Card className="glass-bezel overflow-hidden border-accent/20 bg-[radial-gradient(circle_at_center,_rgba(var(--accent),0.1)_0%,_transparent_70%)]">
                        <CardHeader className="text-center bg-accent/5 p-4 relative">
                            <motion.div animate={{ opacity: [0.3, 0.7, 0.3] }} transition={{ duration: 2, repeat: Infinity }} className="absolute inset-0 bg-yellow-400/20 blur-xl" />
                            <CardTitle className="relative text-sm font-black uppercase tracking-widest text-accent fire-entry-text">Holograma de Forja</CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 flex justify-center bg-black/40">
                            <div className="w-full max-w-[280px]"><PlayerCard player={previewPlayer} forceBattleMode={true} expandable={false} isSelected={true} /></div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <section className="pt-20 space-y-8">
                <header className="flex items-center gap-6 px-4">
                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                    <h2 className="text-2xl main-title-3d">Inventario de Campeonas</h2>
                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                </header>

                {arePlayersLoading ? <Loader2 className="h-10 w-10 animate-spin mx-auto text-accent" /> : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 px-4">
                        {allPlayers?.map(player => (
                            <motion.div key={player.id} whileHover={{ scale: 1.05, y: -5 }} className="flex flex-col gap-2">
                                <PlayerCard player={player} forceBattleMode={true} expandable={false} isSelected={playerToEdit?.id === player.id} className="border-white/5" />
                                <div className="flex gap-1">
                                    <Button variant="secondary" size="icon" className="flex-1 h-7 bg-white/10" onClick={() => handleEditClick(player)}><Pencil className="h-3 w-3" /></Button>
                                    <Button variant="destructive" size="icon" className="h-7 w-7" onClick={() => setPlayerToDelete(player)}><Trash2 className="h-3 w-3" /></Button>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    </MainLayout>
  );
}
