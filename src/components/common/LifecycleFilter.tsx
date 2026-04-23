import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { type RecordView, RECORD_VIEW_LABELS } from '@/lib/recordLifecycle';

interface LifecycleFilterProps {
  value: RecordView;
  onChange: (v: RecordView) => void;
  options?: RecordView[];
  className?: string;
}

const DEFAULT_OPTIONS: RecordView[] = ['active', 'history', 'archived', 'all'];

export function LifecycleFilter({ value, onChange, options = DEFAULT_OPTIONS, className }: LifecycleFilterProps) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as RecordView)}
      className={className}
      variant="outline"
      size="sm"
    >
      {options.map((opt) => (
        <ToggleGroupItem
          key={opt}
          value={opt}
          className="text-xs px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
        >
          {RECORD_VIEW_LABELS[opt]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
