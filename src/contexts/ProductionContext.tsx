import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { 
  ProductionBatch, 
  TransferOrder, 
  generateMockBatches, 
  generateBatchNumber,
  getBatchStatus,
  ICE_CREAM_FLAVORS
} from '@/types/production';

interface ProductionContextType {
  batches: ProductionBatch[];
  todayBatches: ProductionBatch[];
  warehouseBatches: ProductionBatch[];
  transfers: TransferOrder[];
  addBatch: (flavorId: string, quantity: number) => void;
  transferOut: (recipientId: string, recipientName: string, batchId: string, quantity: number) => void;
  getBatchesByFlavor: (flavorId: string) => ProductionBatch[];
}

const ProductionContext = createContext<ProductionContextType | undefined>(undefined);

export function ProductionProvider({ children }: { children: React.ReactNode }) {
  const [batches, setBatches] = useState<ProductionBatch[]>(generateMockBatches());
  const [transfers, setTransfers] = useState<TransferOrder[]>([]);

  // Partie wyprodukowane dzisiaj
  const todayBatches = useMemo(() => {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    return batches.filter(batch => {
      const batchDate = new Date(batch.productionDate);
      const batchStart = new Date(batchDate.getFullYear(), batchDate.getMonth(), batchDate.getDate());
      return batchStart.getTime() === todayStart.getTime();
    }).sort((a, b) => new Date(b.productionDate).getTime() - new Date(a.productionDate).getTime());
  }, [batches]);

  // Partie w magazynie (wszystkie z quantity > 0)
  const warehouseBatches = useMemo(() => {
    return batches
      .filter(batch => batch.quantity > 0)
      .map(batch => ({
        ...batch,
        status: getBatchStatus(batch.productionDate)
      }))
      .sort((a, b) => new Date(a.productionDate).getTime() - new Date(b.productionDate).getTime());
  }, [batches]);

  // Dodaj nową partię
  const addBatch = useCallback((flavorId: string, quantity: number) => {
    const flavor = ICE_CREAM_FLAVORS.find(f => f.id === flavorId);
    if (!flavor) return;

    const newBatch: ProductionBatch = {
      id: `batch-${Date.now()}`,
      batchNumber: generateBatchNumber(),
      flavorId,
      flavorName: flavor.name,
      quantity,
      productionDate: new Date(),
      status: 'ripening',
    };

    setBatches(prev => [newBatch, ...prev]);
  }, []);

  // Wydaj towar (FIFO)
  const transferOut = useCallback((recipientId: string, recipientName: string, batchId: string, quantity: number) => {
    setBatches(prev => prev.map(batch => {
      if (batch.id === batchId) {
        return { ...batch, quantity: Math.max(0, batch.quantity - quantity) };
      }
      return batch;
    }));

    const batch = batches.find(b => b.id === batchId);
    if (!batch) return;

    const transfer: TransferOrder = {
      id: `transfer-${Date.now()}`,
      recipientId,
      recipientName,
      items: [{
        batchId,
        flavorName: batch.flavorName,
        quantity,
      }],
      createdAt: new Date(),
    };

    setTransfers(prev => [transfer, ...prev]);
  }, [batches]);

  // Pobierz partie dla danego smaku (posortowane FIFO - od najstarszej)
  const getBatchesByFlavor = useCallback((flavorId: string) => {
    return batches
      .filter(batch => batch.flavorId === flavorId && batch.quantity > 0)
      .map(batch => ({
        ...batch,
        status: getBatchStatus(batch.productionDate)
      }))
      .sort((a, b) => new Date(a.productionDate).getTime() - new Date(b.productionDate).getTime());
  }, [batches]);

  return (
    <ProductionContext.Provider value={{
      batches,
      todayBatches,
      warehouseBatches,
      transfers,
      addBatch,
      transferOut,
      getBatchesByFlavor,
    }}>
      {children}
    </ProductionContext.Provider>
  );
}

export function useProduction() {
  const context = useContext(ProductionContext);
  if (context === undefined) {
    throw new Error('useProduction must be used within a ProductionProvider');
  }
  return context;
}
