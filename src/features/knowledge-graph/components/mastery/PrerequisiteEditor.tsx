'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

export interface PrerequisiteEditorProps {
  /** What must be learned first today. `linkId` is null for a relation the AI extracted. */
  current: { id: string; label: string; linkId: string | null }[];
  options: { id: string; label: string }[];
  isSaving: boolean;
  onAdd: (prerequisiteId: string) => void;
  onRemove: (linkId: string) => void;
}

export function PrerequisiteEditor({ current, options, isSaving, onAdd, onRemove }: PrerequisiteEditorProps) {
  const t = useTranslations('knowledgeGraph.mastery');
  const [chosen, setChosen] = useState('');
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const canAdd = options.some((option) => option.id === chosen) && !isSaving;

  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold text-foreground">{t('prerequisitesTitle')}</h3>
      {current.length === 0 && <p className="text-xs text-muted-foreground">{t('noneYet')}</p>}
      <ul className="space-y-1">
        {current.map((item) => (
          <li key={item.id} className="flex items-center gap-2 rounded-full bg-secondary py-1 pl-4 pr-1 text-xs">
            <span className="min-w-0 flex-1 truncate text-foreground">{item.label}</span>
            {item.linkId === null ? (
              <span className="whitespace-nowrap px-3 py-1.5 text-muted-foreground">{t('fromAi')}</span>
            ) : confirmingId === item.linkId ? (
              <>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => {
                    onRemove(item.linkId as string);
                    setConfirmingId(null);
                  }}
                  className="whitespace-nowrap rounded-full bg-destructive px-3 py-1.5 font-semibold text-destructive-foreground"
                >
                  {t('confirmRemove')}
                </button>
                <button type="button" onClick={() => setConfirmingId(null)} className="whitespace-nowrap rounded-full px-3 py-1.5">
                  {t('cancel')}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingId(item.linkId)}
                aria-label={t('remove', { name: item.label })}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface-hover"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      {options.length > 0 && (
        <div className="flex gap-2">
          <select
            aria-label={t('addLabel')}
            value={chosen}
            onChange={(event) => setChosen(event.target.value)}
            className="h-9 min-w-0 flex-1 rounded-full bg-secondary px-3 text-xs text-foreground"
          >
            <option value="">{t('choose')}</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
          <button
            type="button"
            disabled={!canAdd}
            onClick={() => {
              onAdd(chosen);
              setChosen('');
            }}
            className="whitespace-nowrap rounded-full bg-primary-container px-4 text-xs font-bold text-primary-on-container disabled:opacity-50"
          >
            {t('add')}
          </button>
        </div>
      )}
    </div>
  );
}
