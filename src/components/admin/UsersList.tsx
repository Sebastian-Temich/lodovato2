import { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, KeyRound, Trash2, Loader2, RefreshCw, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { UserRole, ROLE_LABELS } from '@/types/auth';
import { AddUserModal } from './AddUserModal';
import { BLAD_RESETU, ResetPasswordModal } from './ResetPasswordModal';
import { supabase } from '@/integrations/supabase/client';
import { OknoPotwierdzenia } from '@/components/wspolne/OknoPotwierdzenia';

/** Limit czasu „Resetuj” z karty W-93 („Odpowiedzi i błędy”). */
const LIMIT_RESETU_MS = 10_000;

interface AdminUser {
  email: string;
  name: string;
  role: UserRole | null;
  userId: string;
  createdAt: string;
}

/**
 * Powód odmowy z treści odpowiedzi spoza 2xx (W-51, B-301): `supabase.functions.invoke` daje wtedy
 * `FunctionsHttpError` z ogólnym `message`, a treść `{ error: "…" }` jest w `error.context` (Response).
 * Treść nie-JSON, bez pola `error` albo brak odpowiedzi → `null`.
 */
async function powodOdmowy(error: unknown): Promise<string | null> {
  const context = (error as { context?: unknown } | null)?.context as { text?: () => Promise<string> } | undefined;
  if (!context || typeof context.text !== 'function') return null;
  try {
    const body: unknown = JSON.parse(await context.text());
    const powod = (body as { error?: unknown } | null)?.error;
    return typeof powod === 'string' && powod.trim() ? powod : null;
  } catch {
    return null;
  }
}

/** `bladOgolny`: komunikat, gdy serwer nie podał powodu; `limitMs`: przerwanie żądania bez odpowiedzi. */
export async function callAdminApi(
  action: string,
  params: Record<string, unknown> = {},
  { bladOgolny = 'Błąd serwera', limitMs }: { bladOgolny?: string; limitMs?: number } = {},
) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Brak sesji');

  const response = await supabase.functions.invoke('admin-users', {
    body: { action, ...params },
    ...(limitMs ? { timeout: limitMs } : {}),
  });

  if (response.error) {
    throw new Error((await powodOdmowy(response.error)) ?? bladOgolny);
  }

  if (response.data?.error) {
    throw new Error(response.data.error);
  }

  return response.data;
}

export function UsersList() {
  const { toast } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);
  const [zmianaRoli, setZmianaRoli] = useState<{ user: AdminUser; newRole: UserRole } | null>(null);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await callAdminApi('list_users');
      setUsers(data.users || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Nie udało się pobrać listy użytkowników';
      toast({ title: 'Błąd', description: msg, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Sort: users without role first (need attention), then by name
  const sortedUsers = useMemo(() => {
    return [...users].sort((a, b) => {
      if (!a.role && b.role) return -1;
      if (a.role && !b.role) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [users]);

  const pendingCount = useMemo(() => users.filter(u => !u.role).length, [users]);

  const handleAddUser = async (email: string, password: string, name: string, role: UserRole) => {
    try {
      await callAdminApi('create_user', { email, password, name, role });
      toast({
        title: 'Użytkownik dodany',
        description: `${name} został dodany do systemu.`,
      });
      setIsAddModalOpen(false);
      fetchUsers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Błąd';
      toast({ title: 'Błąd', description: msg, variant: 'destructive' });
      throw err; // okno zostawia wypełniony formularz
    }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    
    try {
      await callAdminApi('delete_user', { userId: userToDelete.userId });
      toast({
        title: 'Użytkownik usunięty',
        description: `${userToDelete.name} został usunięty z systemu.`,
      });
      fetchUsers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Błąd';
      toast({ title: 'Błąd', description: msg, variant: 'destructive' });
    }
    setUserToDelete(null);
  };

  /** Wynik i błąd pokazuje samo okno „Resetuj Hasło” (karta W-93). */
  const handleResetPassword = async (newPassword: string) => {
    const wynik = await callAdminApi(
      'reset_password',
      { userId: selectedUser?.userId, newPassword },
      { bladOgolny: BLAD_RESETU, limitMs: LIMIT_RESETU_MS },
    );
    return { czesciowo: wynik?.czesciowo === true };
  };

  const openResetModal = (user: AdminUser) => {
    setSelectedUser(user);
    setIsResetModalOpen(true);
  };

  /** Wybór roli z listy otwiera okno potwierdzenia (#181); zapis dopiero po potwierdzeniu. */
  const zaproponujRole = (user: AdminUser, newRole: UserRole) => {
    if (newRole === user.role) return;
    setZmianaRoli({ user, newRole });
  };

  const handleChangeRole = async (user: AdminUser, newRole: UserRole) => {
    try {
      await callAdminApi('update_role', { userId: user.userId, newRole });
      toast({
        title: user.role ? 'Rola zmieniona' : 'Rola przypisana',
        description: `${user.name} → ${ROLE_LABELS[newRole]}`,
      });
      fetchUsers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Błąd';
      toast({ title: 'Błąd', description: msg, variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <Card className="border-2 border-brand-black/10">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-brand-black" />
          <span className="ml-3 text-sm text-muted-foreground">Ładowanie użytkowników...</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-2 border-brand-black/10">
        <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle className="text-base md:text-lg font-black uppercase tracking-tight flex items-center gap-2">
              Lista Użytkowników ({users.length})
              {pendingCount > 0 && (
                <Badge variant="destructive" className="text-[10px] uppercase">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  {pendingCount} oczekujących
                </Badge>
              )}
            </CardTitle>
            <p className="text-xs text-muted-foreground">Zarządzanie kontami, rolami i statusami aktywności.</p>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button
              onClick={fetchUsers}
              variant="outline"
              size="sm"
              aria-label="Odśwież listę użytkowników"
            >
              <RefreshCw aria-hidden="true" className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => setIsAddModalOpen(true)}
              className="bg-brand-black text-white hover:bg-brand-black/90 flex-1 sm:flex-initial"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              <span className="sm:hidden">DODAJ</span>
              <span className="hidden sm:inline">DODAJ UŻYTKOWNIKA</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-3 md:p-6">
          {users.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Brak użytkowników w systemie.</p>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Email</TableHead>
                      <TableHead>Imię</TableHead>
                      <TableHead>Rola</TableHead>
                      <TableHead className="text-right">Akcje</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedUsers.map((user) => (
                      <TableRow key={user.userId} className={!user.role ? 'bg-destructive/5' : ''}>
                        <TableCell className="font-medium">{user.email}</TableCell>
                        <TableCell>{user.name}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {!user.role && (
                              <Badge variant="destructive" className="text-[10px] uppercase whitespace-nowrap">
                                <AlertTriangle className="w-3 h-3 mr-1" />
                                Brak roli
                              </Badge>
                            )}
                            <Select
                              value={user.role ?? undefined}
                              onValueChange={(v) => zaproponujRole(user, v as UserRole)}
                            >
                              <SelectTrigger className="w-[160px] h-8 text-xs" aria-label={`Rola: ${user.name}`}>
                                <SelectValue placeholder="Przypisz rolę" />
                              </SelectTrigger>
                              <SelectContent>
                                {(Object.entries(ROLE_LABELS) as [UserRole, string][]).map(([key, label]) => (
                                  <SelectItem key={key} value={key}>{label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openResetModal(user)}
                          >
                            <KeyRound className="w-4 h-4 mr-1" />
                            Resetuj
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            aria-label={`Usuń użytkownika: ${user.name}`}
                            onClick={() => setUserToDelete(user)}
                          >
                            <Trash2 aria-hidden="true" className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {sortedUsers.map((user) => (
                  <div
                    key={user.userId}
                    className={`p-3 rounded-lg border-2 space-y-2 ${
                      !user.role ? 'border-destructive/40 bg-destructive/5' : 'border-brand-black/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-brand-black truncate">{user.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      </div>
                      {!user.role && (
                        <Badge variant="destructive" className="text-[10px] uppercase whitespace-nowrap">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Brak roli
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <Select
                        value={user.role ?? undefined}
                        onValueChange={(v) => zaproponujRole(user, v as UserRole)}
                      >
                        <SelectTrigger className="w-[140px] h-8 text-xs" aria-label={`Rola: ${user.name}`}>
                          <SelectValue placeholder="Przypisz rolę" />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.entries(ROLE_LABELS) as [UserRole, string][]).map(([key, label]) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openResetModal(user)}
                          className="h-8 px-2"
                          aria-label={`Resetuj hasło: ${user.name}`}
                        >
                          <KeyRound aria-hidden="true" className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setUserToDelete(user)}
                          className="h-8 px-2"
                          aria-label={`Usuń użytkownika: ${user.name}`}
                        >
                          <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <AddUserModal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onAdd={handleAddUser}
      />

      <ResetPasswordModal
        open={isResetModalOpen}
        onOpenChange={setIsResetModalOpen}
        userEmail={selectedUser?.email || ''}
        onReset={handleResetPassword}
      />

      <AlertDialog open={!!userToDelete} onOpenChange={() => setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Czy na pewno chcesz usunąć użytkownika?</AlertDialogTitle>
            <AlertDialogDescription>
              Użytkownik <strong>{userToDelete?.name}</strong> ({userToDelete?.email}) zostanie
              trwale usunięty z systemu. Tej operacji nie można cofnąć.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Anuluj</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Usuń
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <OknoPotwierdzenia
        otwarte={!!zmianaRoli}
        onZmianaOtwarcia={(o) => !o && setZmianaRoli(null)}
        tytul={zmianaRoli?.user.role ? 'Zmienić rolę użytkownika?' : 'Przypisać rolę użytkownikowi?'}
        opis={
          !zmianaRoli
            ? ''
            : zmianaRoli.user.role
              ? `${zmianaRoli.user.name} otrzyma rolę ${ROLE_LABELS[zmianaRoli.newRole]} zamiast ${ROLE_LABELS[zmianaRoli.user.role]} i dostęp do panelu tej roli.`
              : `${zmianaRoli.user.name} otrzyma rolę ${ROLE_LABELS[zmianaRoli.newRole]} i dostęp do panelu tej roli.`
        }
        etykietaPotwierdzenia={zmianaRoli?.user.role ? 'Zmień rolę' : 'Przypisz rolę'}
        onPotwierdz={() => (zmianaRoli ? handleChangeRole(zmianaRoli.user, zmianaRoli.newRole) : undefined)}
      />
    </>
  );
}
