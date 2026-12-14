import { useState } from 'react';
import { MapPin, Users, Package, ShoppingCart, TrendingUp, Plus, Snowflake, Warehouse, Building, Truck, Pencil, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { POSLocation, LocationType, LOCATION_TYPE_LABELS } from '@/types/admin';
import { AddLocationModal, type NowaLokalizacja } from './AddLocationModal';
import { EditLocationModal } from './EditLocationModal';
import { useAddLocation, useDeleteLocation, type LokalizacjaAdmina } from '@/hooks/useAdmin';
import { BLAD_ZAPISU_MIEJSCA, type Miejsce } from '@/components/mapa/stale';
import { useAdminLocationDetails } from '@/hooks/useAdminLocationDetails';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { LucideIcon } from 'lucide-react';
import { POSContainersSummary } from '@/components/pos/POSContainersSummary';
import { AdminLocationDetailSheet } from './AdminLocationDetailSheet';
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

const TYPE_ICONS: Record<LocationType, LucideIcon> = {
  warehouse: Snowflake,
  dry_storage: Warehouse,
  pos: MapPin,
  b2b_virtual: Building,
  b2b: Building,
  truck: Truck,
};

/** Lokalizacja z useAdminLocations; `lat`/`lng` opcjonalne (W-79, ADR-035). */
type LokalizacjaNaLiscie = POSLocation & Partial<Pick<LokalizacjaAdmina, 'lat' | 'lng'>>;

interface LocationsListProps {
  locations: LokalizacjaNaLiscie[];
  onSelectLocation: (locationId: string) => void;
}

interface StanOknaEdycji {
  open: boolean;
  locationId: string;
  locationName: string;
  locationType?: LocationType;
  leaderId: string | null;
  address: string;
  lat: number | null;
  lng: number | null;
}

const OKNO_EDYCJI_ZAMKNIETE: StanOknaEdycji = {
  open: false,
  locationId: '',
  locationName: '',
  locationType: undefined,
  leaderId: null,
  address: '',
  lat: null,
  lng: null,
};

export function LocationsList({ locations, onSelectLocation }: LocationsListProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editModal, setEditModal] = useState<StanOknaEdycji>(OKNO_EDYCJI_ZAMKNIETE);
  const [selectedLocation, setSelectedLocation] = useState<POSLocation | null>(null);
  const [locationToDelete, setLocationToDelete] = useState<POSLocation | null>(null);
  const addLocation = useAddLocation();
  const deleteLocation = useDeleteLocation();
  const { data: details } = useAdminLocationDetails();
  const { toast } = useToast();
  const qc = useQueryClient();

  // `miejsce` jest tylko, gdy okno zmieniło pinezkę (W-79): wtedy zapis obejmuje też lat i lng.
  const handleSaveLeader = async (locationId: string, leaderId: string | null, miejsce?: Miejsce | null) => {
    const zMiejscem = miejsce !== undefined;
    const zmiany = zMiejscem
      ? { leader_id: leaderId, lat: miejsce?.lat ?? null, lng: miejsce?.lng ?? null }
      : { leader_id: leaderId };
    try {
      const { error } = await supabase
        .from('pos_locations')
        .update(zmiany)
        .eq('id', locationId);
      if (error) throw error;
      toast({ title: zMiejscem ? 'Zapisano lokalizację' : 'Zapisano lidera lokalizacji' });
      qc.invalidateQueries({ queryKey: ['admin-locations'] });
      qc.invalidateQueries({ queryKey: ['admin-location-details'] });
    } catch (e: any) {
      if (zMiejscem) {
        // Karta W-79, „Odpowiedzi i błędy”: toast z karty, w konsoli tylko kod błędu PostgREST.
        console.warn(`[lokalizacje] Zapis miejsca na mapie odrzucony: ${e?.code ?? 'nieznany'}`);
        toast({ title: BLAD_ZAPISU_MIEJSCA, variant: 'destructive' });
        return;
      }
      toast({ title: 'Błąd', description: e.message, variant: 'destructive' });
    }
  };

  const handleAdd = (data: NowaLokalizacja) => {
    addLocation.mutate(data, {
      onSuccess: () => toast({ title: 'Dodano lokalizację' }),
      onError: (e) => toast({ title: 'Błąd', description: e.message, variant: 'destructive' }),
    });
  };

  const handleDeleteLocation = () => {
    if (!locationToDelete) return;

    deleteLocation.mutate(locationToDelete.id, {
      onSuccess: (locationName) => {
        toast({ title: 'Usunięto lokalizację', description: `Lokalizacja ${locationName} została usunięta.` });
        setLocationToDelete(null);
      },
      onError: (e: Error) => {
        toast({ title: 'Nie można usunąć lokalizacji', description: e.message, variant: 'destructive' });
        setLocationToDelete(null);
      },
    });
  };

  const posLocations = locations.filter((l) => l.type === 'pos');
  const b2bLocations = locations.filter((l) => l.type === 'b2b_virtual' || l.type === ('b2b' as LocationType));
  const warehouseLocations = locations.filter((l) => l.type === 'warehouse');
  const dryLocations = locations.filter((l) => l.type === 'dry_storage');
  const truckLocations = locations.filter((l) => l.type === 'truck');

  const renderLocationCard = (location: LokalizacjaNaLiscie) => {
    const TypeIcon = TYPE_ICONS[location.type] || MapPin;
    const d = details?.[location.id];

    const leader = d?.employees.find((e) => e.role === 'leader');
    const sellers = d?.employees.filter((e) => e.role === 'seller') ?? [];

    return (
      <AccordionItem key={location.id} value={location.id} data-lokalizacja={location.id} className="border-2 rounded-lg mb-3 border-brand-black/10 hover:border-brand-black/20 transition-colors">
        <AccordionTrigger className="px-3 md:px-4 py-3 hover:no-underline">
          <div className="flex items-center gap-3 md:gap-4 flex-1 min-w-0">
            <div className="w-10 h-10 md:w-12 md:h-12 bg-brand-peach rounded-xl flex items-center justify-center flex-shrink-0">
              <TypeIcon className="w-5 h-5 md:w-6 md:h-6 text-brand-black" />
            </div>
            <div className="flex-1 min-w-0 text-left">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-brand-black text-sm md:text-base">{location.name}</h3>
                <Badge variant="secondary" className="text-[10px] md:text-xs">
                  {LOCATION_TYPE_LABELS[location.type] || location.type}
                </Badge>
              </div>
              <p className="text-xs md:text-sm text-muted-foreground truncate">{location.address}</p>
            </div>
             <div className="flex items-center gap-2 flex-shrink-0">
              {/* Stan efektywny z useAdminLocations, ten sam co w „Stanie globalnym” (Ł1, #167). */}
              <Badge variant="outline" className="flex items-center gap-1 text-xs" data-stan-lokalizacji>
                <Package className="w-3 h-3" />
                {location.currentStock} szt
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                aria-label={`Edytuj lokalizację: ${location.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setEditModal({
                    open: true,
                    locationId: location.id,
                    locationName: location.name,
                    locationType: location.type,
                    leaderId: null,
                    address: location.address,
                    lat: location.lat ?? null,
                    lng: location.lng ?? null,
                  });
                }}
              >
                <Pencil aria-hidden="true" className="w-4 h-4" />
              </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                  aria-label={`Usuń lokalizację: ${location.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setLocationToDelete(location);
                  }}
                >
                  <Trash2 aria-hidden="true" className="w-4 h-4" />
                </Button>
            </div>
          </div>
        </AccordionTrigger>
        <AccordionContent className="px-3 md:px-4 pb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
            {location.type === 'pos' && (
              <div className="md:col-span-2">
                <POSContainersSummary locationId={location.id} />
              </div>
            )}
            {/* Pracownicy */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Pracownicy
              </h4>
              {leader && (
                <div className="flex items-center gap-2 text-sm">
                  <Badge variant="default" className="text-[10px] px-1.5 py-0">Lider</Badge>
                  <span className="font-medium">{leader.name}</span>
                </div>
              )}
              {!leader && (
                <p className="text-xs text-muted-foreground italic">Brak lidera</p>
              )}
              {sellers.length > 0 ? (
                <div className="space-y-1">
                  {sellers.map((s) => (
                    <div key={s.id} className="flex items-center gap-2 text-sm">
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">Sprzedawca</Badge>
                      <span className={s.isActive ? '' : 'text-muted-foreground line-through'}>{s.name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">Brak sprzedawców</p>
              )}
            </div>

            {/* KPI */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg border p-3 text-center">
                <TrendingUp className="w-4 h-4 mx-auto mb-1 text-foreground" />
                <p className="text-lg font-bold">{d?.totalSold ?? 0}</p>
                <p className="text-[10px] text-muted-foreground uppercase">Sprzedane</p>
              </div>
              <div className="rounded-lg border p-3 text-center">
                <ShoppingCart className="w-4 h-4 mx-auto mb-1 text-foreground" />
                <p className="text-lg font-bold">{d?.totalOrdered ?? 0}</p>
                <p className="text-[10px] text-muted-foreground uppercase">Zamówione</p>
              </div>
              <div className="rounded-lg border p-3 text-center">
                <Package className="w-4 h-4 mx-auto mb-1 text-foreground" />
                <p className="text-lg font-bold">{location.currentStock}</p>
                <p className="text-[10px] text-muted-foreground uppercase">Stan</p>
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => {
              onSelectLocation(location.id);
              setSelectedLocation(location);
            }}
          >
            Szczegóły lokalizacji →
          </Button>
        </AccordionContent>
      </AccordionItem>
    );
  };

  const renderSection = (title: string, icon: React.ReactNode, locs: LokalizacjaNaLiscie[]) => {
    if (locs.length === 0) return null;
    return (
      <div className="space-y-2">
        <h2 className="text-sm md:text-base font-bold uppercase tracking-wider flex items-center gap-2 text-muted-foreground">
          {icon} {title} <Badge variant="secondary" className="text-xs">{locs.length}</Badge>
        </h2>
        <Accordion type="multiple" className="space-y-0">
          {locs.map(renderLocationCard)}
        </Accordion>
      </div>
    );
  };

  return (
    <>
      <Card className="border-2">
        <CardHeader className="p-4 md:p-6">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <CardTitle className="text-base md:text-lg font-bold uppercase tracking-wider flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              Lokalizacje
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">Zarządzanie punktami, mroźniami, pojazdami i magazynami suchymi.</p>
            <Button size="sm" onClick={() => setModalOpen(true)} className="gap-1">
              <Plus className="w-4 h-4" /> Dodaj
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-3 md:p-6 space-y-6">
          {renderSection('Punkty Sprzedaży (POS)', <MapPin className="w-4 h-4" />, posLocations)}
          {renderSection('Lokalizacje B2B', <Building className="w-4 h-4" />, b2bLocations)}
          {renderSection('Mroźnie', <Snowflake className="w-4 h-4" />, warehouseLocations)}
          {renderSection('Magazyny Suche', <Warehouse className="w-4 h-4" />, dryLocations)}
          {renderSection('Pojazdy', <Truck className="w-4 h-4" />, truckLocations)}
          {locations.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">Brak lokalizacji</p>
          )}
        </CardContent>
      </Card>
      <AddLocationModal open={modalOpen} onOpenChange={setModalOpen} onAdd={handleAdd} />
      <EditLocationModal
        open={editModal.open}
        onOpenChange={(open) => setEditModal((prev) => ({ ...prev, open }))}
        locationId={editModal.locationId}
        locationName={editModal.locationName}
        locationType={editModal.locationType}
        currentLeaderId={editModal.leaderId}
        locationAddress={editModal.address}
        currentLat={editModal.lat}
        currentLng={editModal.lng}
        onSave={handleSaveLeader}
      />
      <AdminLocationDetailSheet location={selectedLocation} onClose={() => setSelectedLocation(null)} />
      <AlertDialog open={!!locationToDelete} onOpenChange={(open) => !open && setLocationToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Usunąć lokalizację?</AlertDialogTitle>
            <AlertDialogDescription>
              {locationToDelete?.name
                ? `Ta operacja usunie lokalizację „${locationToDelete.name}”, jeśli nie ma historii operacyjnej.`
                : 'Ta operacja usunie lokalizację, jeśli nie ma historii operacyjnej.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Anuluj</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteLocation}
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
