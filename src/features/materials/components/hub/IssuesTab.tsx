'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import type { DraftIssueGroup, DraftNodeRef } from '../../utils/draft-issues';

const KNOWN_CODES = [
  'MISSING_REQUIRED_FIELD',
  'EMPTY_TOPIC',
  'DUPLICATE_CONCEPT_NAME',
  'INVALID_STEP_NUMBER',
  'EMPTY_GRAPH',
  'SOURCE_REVIEW',
] as const;
type KnownCode = (typeof KNOWN_CODES)[number];

interface IssuesTabProps {
  groups: DraftIssueGroup[];
  /** Parser warnings and reviewer notes: information only. */
  notes: string[];
  onShow: (node: DraftNodeRef) => void;
  onAiRepair?: () => void;
}

export function IssuesTab({ groups, notes, onShow, onAiRepair }: IssuesTabProps) {
  const t = useTranslations('materialsHub.issues');

  if (groups.length === 0 && notes.length === 0) {
    return (
      <p role="status" className="py-8 text-center text-sm text-muted-foreground">
        {t('none')}
      </p>
    );
  }

  const nodeLabel = (node: DraftNodeRef) => {
    const kind = t(`kind.${node.kind}`);
    if (node.kind === 'concept' || node.kind === 'topic') return `${kind}: ${node.name || t('unnamed', { position: node.position })}`;
    return `${node.conceptName || t('unnamedConcept')} · ${kind} ${node.position}`;
  };

  return (
    <div className="space-y-3">
      {onAiRepair && (
        <div className="flex justify-end">
          <button type="button" onClick={onAiRepair} className="whitespace-nowrap rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">
            {t('aiRepair')}
          </button>
        </div>
      )}

      {groups.map((group) => {
        const known = KNOWN_CODES.includes(group.code as KnownCode);
        return (
          <details key={`${group.isBlocker}-${group.code}`} className="rounded-3xl bg-background px-4 py-3">
            <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold text-foreground">
              <span>{known ? t(`code.${group.code as KnownCode}`) : group.code}</span>
              <span
                className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs ${
                  group.isBlocker ? 'bg-destructive text-destructive-foreground' : 'bg-warning-container text-on-warning-container'
                }`}
              >
                {group.isBlocker ? t('blockerCount', { count: group.items.length }) : t('warningCount', { count: group.items.length })}
              </span>
            </summary>
            <ul className="mt-2 space-y-1">
              {group.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
                  <span className="min-w-0 break-words">
                    {item.node ? nodeLabel(item.node) : item.message}
                    {/* Names the missing field, or keeps the wording of an issue we cannot translate. */}
                    {item.node && (group.code === 'MISSING_REQUIRED_FIELD' || !known) && (
                      <span className="ml-1 text-xs">({item.message})</span>
                    )}
                  </span>
                  {item.node && (
                    <button type="button" onClick={() => onShow(item.node!)} className="shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold text-foreground hover:bg-surface-hover">
                      {t('show')}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </details>
        );
      })}

      {notes.length > 0 && (
        <details className="rounded-3xl bg-background px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-foreground">{t('notes', { count: notes.length })}</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {notes.map((note, index) => (
              <li key={index}>{note}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
