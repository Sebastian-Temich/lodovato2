import { useState } from 'react';
import { Plus, Check, X, Package, RotateCcw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Edit2, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { FlavorProduct } from '@/types/admin';
import { AddFlavorModal } from './AddFlavorModal';
import { EditFlavorNameModal } from './EditFlavorNameModal';
import { useToggleFlavorActive, useToggleFlavorB2B, useAddFlavor, useUpdateFlavorName, useDeleteFlavor } from '@/hooks/useAdmin';

interface ProductsTableProps {
  products: FlavorProduct[];
}

export function ProductsTable({ products }: ProductsTableProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFlavor, setEditingFlavor] = useState<FlavorProduct | null>(null);
  
  const toggleActive = useToggleFlavorActive();
  const toggleB2B = useToggleFlavorB2B();
  const addFlavor = useAddFlavor();
  const updateName = useUpdateFlavorName();
  const deleteFlavor = useDeleteFlavor();
  const { toast } = useToast();

  const handleToggleActive = (product: FlavorProduct) => {
    toggleActive.mutate({ id: product.id, currentValue: product.isActive });
  };

  const handleToggleB2B = (product: FlavorProduct) => {
    toggleB2B.mutate({ id: product.id, currentValue: product.isB2BAvailable });
  };

  const handleRename = async (newName: string) => {
    if (!editingFlavor) return;
    try {
      await updateName.mutateAsync({ id: editingFlavor.id, newName });
      toast({ title: 'Zaktualizowano', description: `Nazwa zmieniona na: ${newName}` });
    } catch {
      toast({ title: 'Błąd', description: 'Nie udało się zaktualizować nazwy.', variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Czy na pewno chcesz OSTATECZNIE usunąć produkt "${name}"? Tej operacji nie można cofnąć.`)) return;
    try {
      await deleteFlavor.mutateAsync(id);
      toast({ title: 'Usunięto', description: `Produkt "${name}" został usunięty.` });
    } catch (err: any) {
      if (err.code === '23503') { // Foreign key constraint violation code
        toast({ 
          title: 'Zablokowano usunięcie', 
          description: `Produkt ma powiązaną historię i nie może zostać usunięty by nie zakłócić integralności rekordów. Zmień jego status na Nieaktywny!`, 
          variant: 'destructive' 
        });
      } else {
        toast({ title: 'Błąd', description: 'Nie udało się usunąć produktu.', variant: 'destructive' });
      }
    }
  };

  return (
    <>
      <Card className="border-2">
        <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 md:p-6">
          <CardTitle className="text-base md:text-lg font-bold uppercase tracking-wider">
            Słownik Produktów
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">Zarządzanie bazą smaków — dodawanie, edycja, kategorie i statusy.</p>
          <Button variant="brand" onClick={() => setIsModalOpen(true)} size="sm" className="w-full sm:w-auto">
            <Plus className="w-4 h-4 mr-2" />
            DODAJ SMAK
          </Button>
        </CardHeader>
        <CardContent className="p-3 md:p-6">
          {/* Desktop Table */}
          <div className="hidden lg:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kolor</TableHead>
                  <TableHead>Nazwa</TableHead>
                  <TableHead>Kategoria</TableHead>
                  <TableHead>Cena (PLN)</TableHead>
                  <TableHead>Waga netto</TableHead>
                  <TableHead className="text-center">Opak. zwrotne</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-center">Dostępny B2B</TableHead>
                  <TableHead className="text-right">Akcje</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div
                        className="w-8 h-8 rounded-lg border-2 border-brand-black/10"
                        style={{ backgroundColor: product.color }}
                      />
                    </TableCell>
                    <TableCell className="font-bold">{product.name}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{product.category}</Badge>
                    </TableCell>
                    <TableCell>{product.price} zł</TableCell>
                    <TableCell>
                      {product.defaultNetWeight != null ? `${product.defaultNetWeight} kg` : '—'}
                    </TableCell>
                    <TableCell className="text-center">
                      {product.isReturnablePackaging ? (
                        <RotateCcw className="w-4 h-4 text-emerald-600 mx-auto" />
                      ) : (
                        <Package className="w-4 h-4 text-muted-foreground mx-auto" />
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <button
                        onClick={() => handleToggleActive(product)}
                        className="inline-flex items-center"
                      >
                        {product.isActive ? (
                          <Badge className="bg-emerald-500 text-white cursor-pointer">
                            <Check className="w-3 h-3 mr-1" />
                            Aktywny
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="cursor-pointer">
                            <X className="w-3 h-3 mr-1" />
                            Nieaktywny
                          </Badge>
                        )}
                      </button>
                    </TableCell>
                    <TableCell className="text-center">
                      <Checkbox
                        checked={product.isB2BAvailable}
                        onCheckedChange={() => handleToggleB2B(product)}
                        className="w-5 h-5"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Otwórz menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditingFlavor(product)}>
                            <Edit2 className="w-4 h-4 mr-2" /> Edytuj nazwę
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => handleDelete(product.id, product.name)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" /> Usuń
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile/Tablet Cards */}
          <div className="lg:hidden space-y-3">
            {products.map((product) => (
              <div
                key={product.id}
                className="p-3 rounded-lg border-2 border-brand-black/10"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-lg border-2 border-brand-black/10 flex-shrink-0"
                    style={{ backgroundColor: product.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-brand-black">{product.name}</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      <Badge variant="secondary" className="text-xs">{product.category}</Badge>
                      <span className="text-sm font-medium">{product.price} zł</span>
                      {product.defaultNetWeight != null && (
                        <span className="text-xs text-muted-foreground">{product.defaultNetWeight} kg</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleActive(product)}
                      className="inline-flex items-center"
                    >
                      {product.isActive ? (
                        <Badge className="bg-emerald-500 text-white cursor-pointer text-xs">
                          <Check className="w-3 h-3 mr-1" />
                          Aktywny
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="cursor-pointer text-xs">
                          <X className="w-3 h-3 mr-1" />
                          Nieaktywny
                        </Badge>
                      )}
                    </button>
                    {product.isReturnablePackaging && (
                      <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">B2B</span>
                    <Checkbox
                      checked={product.isB2BAvailable}
                      onCheckedChange={() => handleToggleB2B(product)}
                      className="w-5 h-5"
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t w-full justify-between">
                    <Button variant="outline" size="sm" onClick={() => setEditingFlavor(product)} className="h-7 text-xs flex-1">
                      <Edit2 className="w-3 h-3 mr-1" /> Edytuj
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDelete(product.id, product.name)} className="h-7 text-xs flex-1 text-destructive hover:text-destructive">
                      <Trash2 className="w-3 h-3 mr-1" /> Usuń
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <AddFlavorModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onAdd={addFlavor}
      />

      <EditFlavorNameModal
        open={!!editingFlavor}
        onOpenChange={(open) => !open && setEditingFlavor(null)}
        currentName={editingFlavor?.name || ''}
        onSave={handleRename}
      />
    </>
  );
}
