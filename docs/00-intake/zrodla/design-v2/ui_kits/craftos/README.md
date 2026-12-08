# CraftOS app — UI kit

Click-through recreation of the Lodowato CraftOS PWA (React + shadcn/ui + Tailwind) from `Sebastian-Temich/lodovato2`. Live app: https://lodovato2.lovable.app/

The black pill bottom-left is kit navigation only (not in the product). On the login screen the email decides the role: contains "admin"/"prezes" → Admin, "prod" → Produkcja, "magazyn" → Magazyn, "logist" → Logistyka, "kierowca" → Kierowca, "b2b" → B2B, "nowy" → pending approval, anything else → POS.

Screens
- **Login.jsx** — `pages/Login.tsx` (login / register / reset).
- **Pending.jsx** — `pages/PendingApproval.tsx`.
- **Layout.jsx** — `DashboardLayout.tsx` + shared kit helpers (BackTitle, SegBar, toast host, NotRecreated placeholder).
- **Admin.jsx** — `pages/AdminDashboard.tsx`, `admin/KPICards.tsx`, `admin/AlertsList.tsx`. 17 tabs; Pulpit is recreated (KPI tiles navigate to tabs, alerts dismiss). PREZES uses the same screen.
- **Production.jsx** — `pages/ProductionDashboard.tsx`, `production/FlavorGrid.tsx`, `ProductionModal.tsx`, `TodayProduction.tsx`, `FreezerDashboard.tsx`. Zasilenie (flavor grid → batch modal → today list) and Mroźnia.
- **Warehouse.jsx** — `pages/WarehouseDashboard.tsx`, `warehouse/InventoryList.tsx`, `ReportLossForm.tsx`. Stan Magazynu and Straty.
- **Logistics.jsx** — `pages/LogisticsDashboard.tsx`, `logistics/LogisticsSummary.tsx`, `LogisticsPickingQueue.tsx`. Panel, Zamówienia (accept → pack → load, ripening confirm), Moja Trasa (embeds driver route).
- **Driver.jsx** — `pages/DriverDashboard.tsx`, `driver/TruckInventory.tsx`, `DeliveryList.tsx`, `DeliveryDetail.tsx`. Route list → delivery detail (qty steppers, signature pad, ripening alert) → confirm. Drivers route to /logistics in the real app; shown standalone here.
- **POS.jsx** — `pages/POSDashboard.tsx`, `pos/ActionGrid.tsx`, `POSContainersSummary.tsx`, `POSStockView.tsx`.
- **B2B.jsx** — `pages/B2BDashboard.tsx`, `b2b/ProductCatalog.tsx`.

Not recreated (shown as a dashed "nie jest odtworzona" placeholder): Admin tabs other than Pulpit; Production Historia/Smaki; Warehouse Wydanie Towaru/Zwroty; Logistics Mroźnia/Auto/Zwroty; Driver Zwroty; the Leaflet DeliveryMap; POS Braki/Magazyn suchy/Historia.

## v2 proposals (not in the product yet)
- **Admin v2.html** (AdminV2.jsx) — grouped sidebar, "Wymaga uwagi", B2B pipeline, Prezes overview. Tweaks: role, nav.
- **Magazyn v2.html** (WarehouseV2) — tasks, FIFO stock by flavor, transfers to POS, returns (sale/waste), losses + history, movement ledger with type filter.
- **Logistyka v2.html** (LogisticsV2) — picking kanban, truck load + driver, route timeline, returns & empty containers, freezer availability vs reservations.
- **Produkcja v2.html** (ProductionV2) — "Do produkcji" suggestions, flavor tiles with stock, inline batch panel, freezer balance, flavor catalog (B2B toggle, add flavor), batch history by day.
  All three share the sidebar shell in ShellV2.jsx.
- **Mobile v2.html** — POS (POSV2) and B2B (B2BV2) touch-first, shown in phone + tablet frames (MobileShell.jsx: bottom nav on phone, nav rail on tablet, bottom sheets, 48–64px steppers). Tweaks: role, device.
