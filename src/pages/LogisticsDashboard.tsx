import { useState } from 'react';
import { LayoutDashboard, Snowflake, Package, Truck, RotateCcw, MapPin } from 'lucide-react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { LogisticsSummary } from '@/components/logistics/LogisticsSummary';
import { LogisticsFreezerView } from '@/components/logistics/LogisticsFreezerView';
import { LogisticsPickingQueue } from '@/components/logistics/LogisticsPickingQueue';
import { LogisticsVehicle } from '@/components/logistics/LogisticsVehicle';
import { LogisticsReturns } from '@/components/logistics/LogisticsReturns';
import { LogisticsDriverRoute } from '@/components/logistics/LogisticsDriverRoute';

const TABS = [
  { id: 'panel', label: 'Panel', icon: LayoutDashboard },
  { id: 'freezer', label: 'Mroźnia', icon: Snowflake },
  { id: 'picking', label: 'Zamówienia', icon: Package },
  { id: 'vehicle', label: 'Auto', icon: Truck },
  { id: 'route', label: 'Moja Trasa', icon: MapPin },
  { id: 'returns', label: 'Zwroty', icon: RotateCcw },
] as const;

type TabId = typeof TABS[number]['id'];

export default function LogisticsDashboard() {
  const [tab, setTab] = useState<TabId>('panel');

  return (
    <DashboardLayout>
      <div className="pb-20 md:pb-6 max-w-lg md:max-w-4xl lg:max-w-6xl mx-auto px-2 md:px-4">
        {/* Header z opisem */}
        <div className="bg-brand-peach rounded-2xl p-4 md:p-6 mb-4 relative overflow-hidden">
          <div className="absolute inset-0 polka-dots opacity-30" />
          <div className="relative z-10">
            <h1 className="text-xl md:text-2xl font-black text-brand-black tracking-tight uppercase">Logistyka</h1>
            <p className="text-brand-black/70 mt-1 font-medium text-sm md:text-base">
              Zarządzaj kompletacją zamówień, załadunkiem auta, dostawami i zwrotami.
              <span className="hidden md:inline"> Wybierz sekcję z nawigacji poniżej.</span>
              <span className="md:hidden"> Używaj dolnej nawigacji do przełączania widoków.</span>
            </p>
          </div>
        </div>

        {/* Desktop/tablet: horizontal tab bar */}
        <div className="hidden md:flex gap-1 mb-6 bg-muted rounded-xl p-1">
          {TABS.map(t => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold uppercase tracking-wide transition-colors ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/60'
                }`}
              >
                <t.icon className={`w-4 h-4 ${active ? 'stroke-[2.5]' : ''}`} />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'panel' && <LogisticsSummary onNavigate={(t) => setTab(t as TabId)} />}
        {tab === 'freezer' && <LogisticsFreezerView />}
        {tab === 'picking' && <LogisticsPickingQueue />}
        {tab === 'vehicle' && <LogisticsVehicle />}
        {tab === 'route' && <LogisticsDriverRoute />}
        {tab === 'returns' && <LogisticsReturns />}
      </div>

      {/* Bottom nav - mobile only */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t-2 border-border z-50 safe-area-pb">
        <div className="flex">
          {TABS.map(t => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 flex flex-col items-center gap-1 py-3 transition-colors ${
                  active ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                <t.icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : ''}`} />
                <span className="text-[9px] font-bold uppercase tracking-wider">{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </DashboardLayout>
  );
}
