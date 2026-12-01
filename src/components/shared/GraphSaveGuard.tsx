'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { saveGraphSafely, type GraphSavePreview, type GraphSaveResult } from '@/lib/graph-save';

const BUTTON =
  'whitespace-nowrap rounded-full px-5 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function ConceptChangeDialog({
  preview,
  onChoose,
}: {
  preview: GraphSavePreview;
  onChoose: (isConfirmed: boolean) => void;
}) {
  const t = useTranslations('graphSave');
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const hasConceptChanges = preview.changed.length > 0 || preview.removed.length > 0;
  const replacesOnly = !hasConceptChanges && preview.replacedDocuments.length > 0;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onChoose(false);
      }}
      // The graph modals close on outside clicks; keep clicks in here from reaching them.
      onClick={(event) => event.stopPropagation()}
      className="w-[min(36rem,calc(100vw-2rem))] rounded-3xl bg-surface p-6 text-left text-foreground backdrop:bg-black/50"
    >
      <h2 id={titleId} className="text-lg font-semibold">
        {t(replacesOnly ? 'replacedTitle' : 'title')}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        {replacesOnly ? t('replacedOnlyDescription') : t('description', { added: preview.addedCount })}
      </p>
      <div className="mt-4 max-h-[45vh] space-y-4 overflow-y-auto">
        {preview.replacedDocuments.length > 0 && (
          <section>
            <h3 className="mb-1 text-sm font-semibold">
              {t('replaced', { count: preview.replacedDocuments.length })}
            </h3>
            <p className="mb-2 text-xs leading-relaxed text-muted-foreground">{t('replacedHint')}</p>
            <ul className="space-y-1">
              {preview.replacedDocuments.map((item) => (
                <li key={item.materialId} className="break-words rounded-2xl bg-background px-3 py-2 text-sm">
                  {item.title || item.materialId}
                </li>
              ))}
            </ul>
          </section>
        )}
        {preview.changed.length > 0 && (
          <section>
            <h3 className="mb-1 text-sm font-semibold">{t('changed')}</h3>
            <ul className="space-y-1">
              {preview.changed.map((item) => (
                <li key={`${item.nodeId}/${item.oldCode}`} className="rounded-2xl bg-background px-3 py-2 text-sm">
                  <span className="block font-medium">{item.label || item.oldCode}</span>
                  <span className="block break-all text-xs text-muted-foreground">
                    {item.oldCode} → {item.newCode}
                  </span>
                  <span className="block text-xs">{t('questions', { count: item.questionCount })}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {preview.removed.length > 0 && (
          <section>
            <h3 className="mb-1 text-sm font-semibold">{t('removed')}</h3>
            <ul className="space-y-1">
              {preview.removed.map((item) => (
                <li key={item.conceptId} className="rounded-2xl bg-background px-3 py-2 text-sm">
                  <span className="block font-medium">{item.label || item.conceptId}</span>
                  <span className="block text-xs">{t('questions', { count: item.questionCount })}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        {/* Cancel comes first so that it receives the initial focus. */}
        <button type="button" className={`${BUTTON} bg-primary-container text-on-primary-container`} onClick={() => onChoose(false)}>
          {t('cancel')}
        </button>
        <button type="button" className={`${BUTTON} bg-destructive text-destructive-foreground`} onClick={() => onChoose(true)}>
          {t('confirm')}
        </button>
      </div>
    </dialog>
  );
}

/** Render `dialog` once and wrap each destructive graph write in `run`. */
export function useGraphSaveGuard() {
  const t = useTranslations('graphSave');
  const [pending, setPending] = useState<{
    preview: GraphSavePreview;
    resolve: (isConfirmed: boolean) => void;
  } | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const busyRef = useRef(false);

  async function run<Body extends object, T>(input: {
    endpoint: string;
    body: Body;
    save: (body: Body & { confirmCodeChanges?: boolean }) => Promise<T>;
  }): Promise<GraphSaveResult<T>> {
    // A second click while previewing must not start a second write.
    if (busyRef.current) return { status: 'cancelled' };
    busyRef.current = true;
    setIsBusy(true);
    try {
      const result = await saveGraphSafely({
        ...input,
        confirm: async (preview) => {
          const isConfirmed = await new Promise<boolean>((resolve) => setPending({ preview, resolve }));
          setPending(null);
          return isConfirmed;
        },
      });
      if (result.status === 'failed') toast.error(t(result.reason));
      return result;
    } finally {
      busyRef.current = false;
      setIsBusy(false);
    }
  }

  const dialog = pending ? <ConceptChangeDialog preview={pending.preview} onChoose={pending.resolve} /> : null;
  return { run, dialog, isBusy };
}

export function graphWriteEndpoint(courseId: string, action: 'import-json' | 'apply-ai-repair'): string {
  return `/knowledge-graphs/courses/${encodeURIComponent(courseId)}/${action}`;
}
