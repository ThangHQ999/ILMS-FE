'use client';

interface ScopeSelectProps {
  label: string;
  value: string;
  options: Array<{ id: string; name: string }>;
  onChange: (id: string) => void;
}

export function ScopeSelect({ label, value, options, onChange }: ScopeSelectProps) {
  return (
    <label className="flex min-w-0 max-w-full flex-col gap-1 text-xs font-medium text-muted-foreground">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 max-w-full rounded-full bg-surface px-4 text-sm text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-ring dark:shadow-none"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
    </label>
  );
}
