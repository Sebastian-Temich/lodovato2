import { useState, useEffect, useCallback } from 'react';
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
import { Plus, KeyRound, Trash2, Loader2, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { UserRole, ROLE_LABELS } from '@/types/auth';
import { AddUserModal } from './AddUserModal';
import { ResetPasswordModal } from './ResetPasswordModal';
import { supabase } from '@/integrations/supabase/client';

interface AdminUser {
  email: string;
  name: string;
  role: UserRole;
  userId: string;
  createdAt: string;
}

const ROLE_COLORS: Record<UserRole, string> = {
  ceo: 'bg-purple-500',
  admin: 'bg-purple-500',
  production_manager: 'bg-blue-500',
  warehouse: 'bg-amber-500',
  driver: 'bg-cyan-500',
  pos_leader: 'bg-emerald-500',
  b2b_client: 'bg-gray-500',
  logistics: 'bg-indigo-500',
};

async function callAdminApi(action: string, params: Record<string, unknown> = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Brak sesji');

  const response = await supabase.functions.invoke('admin-users', {
    body: { action, ...params },
  });

  if (response.error) {
    throw new Error(response.error.message || 'Błąd serwera');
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

  const handleResetPassword = async (newPassword: string) => {
    if (!selectedUser) return;
    
    try {
      await callAdminApi('reset_password', { userId: selectedUser.userId, newPassword });
      toast({
        title: 'Hasło zmienione',
        description: `Hasło dla ${selectedUser.email} zostało zaktualizowane.`,
      });
      setIsResetModalOpen(false);
      setSelectedUser(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Błąd';
      toast({ title: 'Błąd', description: msg, variant: 'destructive' });
    }
  };

  const openResetModal = (user: AdminUser) => {
    setSelectedUser(user);
    setIsResetModalOpen(true);
  };

  const handleChangeRole = async (user: AdminUser, newRole: UserRole) => {
    if (newRole === user.role) return;
    try {
      await callAdminApi('update_role', { userId: user.userId, newRole });
      toast({
        title: 'Rola zmieniona',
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
          <CardTitle className="text-base md:text-lg font-black uppercase tracking-tight">
            Lista Użytkowników ({users.length})
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">Zarządzanie kontami użytkowników, rolami i statusami aktywności.</p>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button
              onClick={fetchUsers}
              variant="outline"
              size="sm"
            >
              <RefreshCw className="w-4 h-4" />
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
                    {users.map((user) => (
                      <TableRow key={user.userId}>
                        <TableCell className="font-medium">{user.email}</TableCell>
                        <TableCell>{user.name}</TableCell>
                        <TableCell>
                          <Select value={user.role} onValueChange={(v) => handleChangeRole(user, v as UserRole)}>
                            <SelectTrigger className="w-[160px] h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {(Object.entries(ROLE_LABELS) as [UserRole, string][]).map(([key, label]) => (
                                <SelectItem key={key} value={key}>{label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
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
                            onClick={() => setUserToDelete(user)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {users.map((user) => (
                  <div
                    key={user.userId}
                    className="p-3 rounded-lg border-2 border-brand-black/10 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-brand-black truncate">{user.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <Select value={user.role} onValueChange={(v) => handleChangeRole(user, v as UserRole)}>
                        <SelectTrigger className="w-[140px] h-8 text-xs">
                          <SelectValue />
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
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setUserToDelete(user)}
                          className="h-8 px-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
    </>
  );
}
