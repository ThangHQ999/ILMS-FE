'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useCreateClo } from '../hooks/useOutcomes';
import { createCloSchema } from '../schemas/clo.schema';
import { bloomLevelSchema, type BloomLevel } from '../schemas/plo.schema';

interface CloCreateFormProps {
  courseId: string;
  nextOrder: number;
  onDone: () => void;
}

export function CloCreateForm({ courseId, nextOrder, onDone }: CloCreateFormProps) {
  const t = useTranslations('clo');
  const create = useCreateClo(courseId);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [bloomLevel, setBloomLevel] = useState<BloomLevel>('APPLY');
  const [target, setTarget] = useState('70');

  const input = createCloSchema.safeParse({
    code: code.trim(),
    description: description.trim(),
    bloomLevel,
    orderIndex: nextOrder,
    targetScore: Number(target),
  });
  const field = 'h-10 rounded-full bg-secondary px-4 text-xs text-foreground';

  return (
    <form
      className="grid gap-3 rounded-2xl bg-background p-4 sm:grid-cols-[8rem_1fr_10rem_6rem_auto]"
      onSubmit={(event) => {
        event.preventDefault();
        if (input.success) create.mutate(input.data, { onSuccess: onDone });
      }}
    >
      <input aria-label={t('code')} placeholder={t('code')} maxLength={20} value={code} onChange={(e) => setCode(e.target.value)} className={field} />
      <input aria-label={t('description')} placeholder={t('description')} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} className={field} />
      <select
        aria-label={t('bloomLabel')}
        value={bloomLevel}
        onChange={(e) => setBloomLevel(bloomLevelSchema.parse(e.target.value))}
        className={field}
      >
        {bloomLevelSchema.options.map((level) => (
          <option key={level} value={level}>{t(`bloom.${level}`)}</option>
        ))}
      </select>
      <input aria-label={t('passFrom')} type="number" min={1} max={100} step="0.5" value={target} onChange={(e) => setTarget(e.target.value)} className={field} />
      <button type="submit" disabled={!input.success || create.isPending} className="whitespace-nowrap rounded-full bg-primary-container px-5 text-xs font-bold text-primary-on-container disabled:opacity-50">
        {create.isPending ? t('saving') : t('create')}
      </button>
    </form>
  );
}
