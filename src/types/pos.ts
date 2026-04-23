export interface POSStockItem {
  flavorId: string;
  flavorName: string;
  flavorColor: string;
  /** Liczba kuwet w szafie (mroźni punktowej) — podstawa dla logistyki/braków */
  freezerUnits: number;
  /** Witryna góra — gramy */
  displayTopGrams: number;
  /** Witryna dół — gramy */
  displayBottomGrams: number;
  /** Suma gramów w witrynie */
  displayTotalGrams: number;
  /** Back-compat: równe freezerUnits — używane przez ShortageView/ActionGrid/SalesPanel */
  systemQuantity: number;
  // Batch-level detail for FIFO sales
  batches: {
    batchId: string;
    quantity: number;
    productionDate: string;
  }[];
}
