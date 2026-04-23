import { AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert } from '@/types/admin';
import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { useResolveAlert } from '@/hooks/useAdmin';
import { toast } from '@/hooks/use-toast';

interface AlertsListProps {
  alerts: Alert[];
}

export function AlertsList({ alerts }: AlertsListProps) {
  const resolveAlert = useResolveAlert();

  const handleResolve = (id: string) => {
    resolveAlert.mutate(id, {
      onSuccess: () => toast({ title: 'Alert usunięty' }),
    });
  };

  const getAlertIcon = (type: Alert['type']) => {
    switch (type) {
      case 'error':
        return <AlertCircle className="w-5 h-5 text-brand-red" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      default:
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  const getAlertBadge = (type: Alert['type']) => {
    switch (type) {
      case 'error':
        return <Badge className="bg-brand-red text-white">Błąd</Badge>;
      case 'warning':
        return <Badge className="bg-amber-500 text-white">Ostrzeżenie</Badge>;
      default:
        return <Badge variant="secondary">Informacja</Badge>;
    }
  };

  return (
    <Card className="border-2">
      <CardHeader className="p-4 md:p-6">
        <CardTitle className="text-base md:text-lg font-bold uppercase tracking-wider flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" />
          Aktywne Alerty
        </CardTitle>
        <p className="text-xs text-muted-foreground mt-1">Powiadomienia systemowe o niskich stanach, częściowych dostawach i korektach.</p>
      </CardHeader>
      <CardContent className="p-3 md:p-6">
        {alerts.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">Brak aktywnych alertów</p>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-3 md:p-4 rounded-lg border-2 flex items-start gap-3 md:gap-4 ${
                  alert.type === 'error'
                    ? 'border-brand-red/30 bg-brand-red/5'
                    : alert.type === 'warning'
                    ? 'border-amber-500/30 bg-amber-50'
                    : 'border-blue-500/30 bg-blue-50'
                }`}
              >
                <div className="flex-shrink-0 mt-0.5">{getAlertIcon(alert.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getAlertBadge(alert.type)}
                    <span className="text-xs text-muted-foreground">
                      {format(alert.timestamp, 'HH:mm, d MMM', { locale: pl })}
                    </span>
                  </div>
                  <p className="font-medium text-brand-black mt-1 text-sm md:text-base">{alert.message}</p>
                  <p className="text-xs md:text-sm text-muted-foreground">{alert.location}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="flex-shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive"
                  onClick={() => handleResolve(alert.id)}
                  disabled={resolveAlert.isPending}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
