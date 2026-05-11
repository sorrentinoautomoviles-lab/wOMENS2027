'use client';

import { MainLayout } from '@/components/main-layout';
import { useAdmin } from '@/hooks/use-admin';
import { useCollection, useFirebase, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, ShieldOff, Shield, Ban, Home, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ImpactButton } from '@/components/impact-button';
import { useTranslation } from '@/context/translation-context';

export default function ManageUsersPage() {
    const router = useRouter();
    const { isAdmin, isCheckingAdmin } = useAdmin();
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const { t } = useTranslation();

    const usersQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'user_profiles');
    }, [firestore]);

    const { data: users, isLoading: areUsersLoading } = useCollection<UserProfile>(usersQuery);

    const handleToggleBlock = async (user: UserProfile) => {
        if (!firestore) return;
        const userDocRef = doc(firestore, 'user_profiles', user.id);
        const newStatus = !user.disabled;
        try {
            await updateDocumentNonBlocking(userDocRef, { disabled: newStatus });
            toast({
                title: 'Éxito',
                description: `El usuario ${user.username} ha sido ${newStatus ? 'bloqueado' : 'desbloqueado'}.`
            });
        } catch(error: any) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: `No se pudo actualizar el estado del usuario: ${error.message}`
            });
        }
    };
    
    if (isCheckingAdmin || areUsersLoading) {
        return (
            <MainLayout>
                <div className="flex justify-center items-center h-full">
                    <Loader2 className="h-16 w-16 animate-spin text-primary" />
                </div>
            </MainLayout>
        );
    }
    
    if (!isAdmin) {
        return (
            <MainLayout>
                <Card className="max-w-md mx-auto">
                    <CardHeader>
                        <CardTitle>Acceso Denegado</CardTitle>
                        <CardDescription>No tienes permiso para acceder a esta página.</CardDescription>
                    </CardHeader>
                    <CardContent className="text-center">
                        <Ban className="h-16 w-16 text-destructive mx-auto mb-4" />
                        <Link href="/dashboard">
                            <Button>Volver al Panel de Control</Button>
                        </Link>
                    </CardContent>
                </Card>
            </MainLayout>
        );
    }

    return (
        <MainLayout>
            <div className="space-y-8">
                <header>
                    <h1 className="text-3xl md:text-4xl font-headline font-bold">Gestionar Usuarios</h1>
                    <p className="text-muted-foreground mt-2">Supervisa y administra el acceso de los usuarios a la aplicación.</p>
                </header>

                <Card>
                    <CardHeader>
                        <CardTitle>Lista de Usuarios</CardTitle>
                        <CardDescription>
                            Aquí puedes ver todos los usuarios registrados y gestionar su estado.
                            <br />
                            <span className="text-xs text-muted-foreground">Nota: La información de IP y ubicación no se puede obtener por limitaciones técnicas y de privacidad.</span>
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Usuario</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Fecha de Registro</TableHead>
                                    <TableHead>IP / Ubicación</TableHead>
                                    <TableHead>Estado</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {users && users.length > 0 ? (
                                    users.map(user => (
                                        <TableRow key={user.id}>
                                            <TableCell className="font-medium">{user.username}</TableCell>
                                            <TableCell>{user.email}</TableCell>
                                            <TableCell>{user.createdAt ? format(new Date(user.createdAt), "dd/MM/yyyy HH:mm") : 'N/A'}</TableCell>
                                            <TableCell className="text-muted-foreground italic">No disponible</TableCell>
                                            <TableCell>
                                                <Badge variant={user.disabled ? 'destructive' : 'secondary'}>
                                                    {user.disabled ? 'Bloqueado' : 'Activo'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button 
                                                    variant={user.disabled ? 'outline' : 'destructive'} 
                                                    size="sm"
                                                    onClick={() => handleToggleBlock(user)}
                                                >
                                                    {user.disabled ? <Shield className="mr-2 h-4 w-4"/> : <ShieldOff className="mr-2 h-4 w-4" />}
                                                    {user.disabled ? 'Desbloquear' : 'Bloquear'}
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center">
                                            No se encontraron usuarios.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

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
