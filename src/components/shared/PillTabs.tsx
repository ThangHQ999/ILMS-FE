'use client';

export interface PillTab<K extends string> {
  key: K;
  label: string;
  /** Material Symbols name. */
  icon: string;
  iconClassName?: string;
  count?: number;
}

interface PillTabsProps<K extends string> {
  tabs: PillTab<K>[];
  value: K;
  onChange: (key: K) => void;
}

/** The tab row used by the course pages, so every tab in a row looks the same. */
export function PillTabs<K extends string>({ tabs, value, onChange }: PillTabsProps<K>) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-1">
      {tabs.map((tab) => {
        const active = tab.key === value;
        return (
          <button
            key={tab.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(tab.key)}
            className={`flex items-center gap-2 whitespace-nowrap px-5 py-2 rounded-full text-xs sm:text-sm border-[3px] transition-all cursor-pointer ${active
                ? 'bg-[#0059bb] text-white border-[#0059bb] shadow-sm font-bold'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-300/60 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 font-semibold'
              }`}
          >
            <span className={`material-symbols-outlined text-[20px] ${tab.iconClassName ?? ''}`} aria-hidden="true">
              {tab.icon}
            </span>
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-mono ${active
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
