'use client';

import React, { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useConfirm } from '@/components/shared';
import { extractDraftGraphOverview, type DraftEntitySummary, type IngestionDraft } from '../../schemas/ingestion.schema';
import {
  addEntityToDraft,
  addRelationToDraft,
  addTopicToDraft,
  deleteEntityFromDraft,
  deleteRelationFromDraft,
  deleteTopicFromDraft,
  parseDraftGraph,
  stringifyDraftGraph,
  updateEntityInDraft,
  type DraftEntity,
} from '../../utils/draft-graph-crud';
import { relationView } from '../../utils/draft-relations';
import { DraftCreateEntityModal } from './modals/DraftCreateEntityModal';
import { DraftCreateRelationModal } from './modals/DraftCreateRelationModal';
import { DraftCreateTopicModal } from './modals/DraftCreateTopicModal';
import { DraftEntityEditorModal } from './modals/DraftEntityEditorModal';

interface DraftEntitiesChecklistProps {
  draft: IngestionDraft;
  text?: string;
  editable?: boolean;
  onChange?: (newText: string) => void;
  initialSearch?: string;
}

const BUTTON = 'whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50';
const ICON_BUTTON = 'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-hover';
const HEADING = 'text-xs font-semibold uppercase text-muted-foreground';

function Icon({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="material-symbols-outlined !text-[18px]">
      {name}
    </span>
  );
}

export function DraftEntitiesChecklist({
  draft,
  text,
  editable = false,
  onChange,
  initialSearch = '',
}: DraftEntitiesChecklistProps) {
  const t = useTranslations('materialsHub.content');
  const confirm = useConfirm();
  const [search, setSearch] = useState(initialSearch);
  const [isAddEntityOpen, setIsAddEntityOpen] = useState(false);
  const [isAddRelationOpen, setIsAddRelationOpen] = useState(false);
  const [isAddTopicOpen, setIsAddTopicOpen] = useState(false);
  const [editingEntityIndex, setEditingEntityIndex] = useState<number | null>(null);

  const draftData = useMemo(
    () => parseDraftGraph(text || JSON.stringify(draft.graph ?? {})),
    [draft.graph, text]
  );
  const overview = useMemo(
    () => extractDraftGraphOverview(draftData as unknown as Record<string, unknown>),
    [draftData]
  );
  const needle = search.trim().toLowerCase();
  const entities = needle
    ? overview.entities.filter((entity) =>
        [entity.name, entity.description, entity.definition].some((value) => value.toLowerCase().includes(needle))
      )
    : overview.entities;
  const relations = (draftData.knowledge_relations ?? []).map((relation) => relationView(relation, draftData.entities ?? []));
  const canLink = (draftData.entities?.length ?? 0) >= 2;

  const change = (next: ReturnType<typeof parseDraftGraph>) => onChange?.(stringifyDraftGraph(next));

  const confirmDelete = async (name: string, run: () => void) => {
    const ok = await confirm({
      title: t('deleteTitle'),
      message: t('deleteMessage', { name }),
      variant: 'danger',
      confirmText: t('delete'),
      cancelText: t('cancel'),
    });
    if (ok) run();
  };

  const saveEntity = (updated: DraftEntity) => {
    if (editingEntityIndex === null || !draftData.entities?.[editingEntityIndex]) return;
    // Renames references first, then stores everything else the editor changed.
    const next = updateEntityInDraft(draftData, editingEntityIndex, { name: updated.name });
    next.entities![editingEntityIndex] = updated;
    change(next);
  };

  const counts = (entity: DraftEntitySummary) =>
    [
      entity.processesCount && t('processes', { count: entity.processesCount }),
      entity.exercisesCount && t('exercises', { count: entity.exercisesCount }),
      entity.examplesCount && t('examples', { count: entity.examplesCount }),
      entity.argumentsCount && t('arguments', { count: entity.argumentsCount }),
    ]
      .filter(Boolean)
      .join(' · ');

  return (
    <div className="space-y-5 text-left">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label={t('search')}
          placeholder={t('search')}
          className="min-w-[12rem] flex-1 rounded-full bg-background px-4 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        {editable && (
          <>
            <button type="button" className={`${BUTTON} bg-primary text-primary-foreground`} onClick={() => setIsAddEntityOpen(true)}>
              {t('addConcept')}
            </button>
            <button type="button" className={`${BUTTON} bg-muted text-muted-foreground`} onClick={() => setIsAddTopicOpen(true)}>
              {t('addTopic')}
            </button>
            <button type="button" className={`${BUTTON} bg-muted text-muted-foreground`} disabled={!canLink} onClick={() => setIsAddRelationOpen(true)}>
              {t('addRelation')}
            </button>
          </>
        )}
      </div>

      {overview.topics.length > 0 && (
        <section className="space-y-2">
          <h3 className={HEADING}>{t('topics', { count: overview.topics.length })}</h3>
          <ul className="flex flex-wrap gap-2">
            {overview.topics.map((topic, index) => (
              <li key={`${topic.name}-${index}`} className="flex items-center gap-1 rounded-full bg-background py-1 pl-3 pr-1 text-sm text-foreground">
                <span>{topic.name}</span>
                <span className="text-xs text-muted-foreground">· {t('conceptCount', { count: topic.conceptsIncluded.length })}</span>
                {editable && (
                  <button
                    type="button"
                    className={ICON_BUTTON}
                    aria-label={t('deleteNamed', { name: topic.name })}
                    onClick={() => void confirmDelete(topic.name, () => change(deleteTopicFromDraft(draftData, index)))}
                  >
                    <Icon name="close" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h3 className={HEADING}>{t('concepts', { count: overview.entities.length })}</h3>
        {entities.length === 0 ? (
          <p role="status" className="rounded-3xl bg-background p-6 text-center text-sm text-muted-foreground">
            {overview.entities.length === 0 ? t('noConcepts') : t('noMatch')}
          </p>
        ) : (
          <ul className="space-y-2">
            {entities.map((entity) => (
              <li key={`${entity.name}-${entity.index}`} className="flex items-start gap-3 rounded-3xl bg-background px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-foreground">{entity.name}</p>
                  {(entity.definition || entity.description) && (
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {entity.definition || entity.description}
                    </p>
                  )}
                  {counts(entity) && <p className="mt-1 text-xs text-muted-foreground">{counts(entity)}</p>}
                </div>
                {editable && (
                  <div className="flex shrink-0">
                    <button type="button" className={ICON_BUTTON} aria-label={t('editNamed', { name: entity.name })} onClick={() => setEditingEntityIndex(entity.index)}>
                      <Icon name="edit" />
                    </button>
                    <button
                      type="button"
                      className={ICON_BUTTON}
                      aria-label={t('deleteNamed', { name: entity.name })}
                      onClick={() => void confirmDelete(entity.name, () => change(deleteEntityFromDraft(draftData, entity.index)))}
                    >
                      <Icon name="delete" />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h3 className={HEADING}>{t('relations', { count: relations.length })}</h3>
        {relations.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('noRelations')}</p>
        ) : (
          <ul className="space-y-1">
            {relations.map((relation, index) => {
              const label = `${relation.source} → ${relation.target}`;
              return (
                <li key={index} className="flex items-center gap-2 rounded-full bg-background py-1 pl-4 pr-1 text-sm text-foreground">
                  <span className="min-w-0 flex-1 truncate" title={label}>
                    {label}
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-xs text-muted-foreground">{relation.kind}</span>
                  {editable && (
                    <button
                      type="button"
                      className={ICON_BUTTON}
                      aria-label={t('deleteNamed', { name: label })}
                      onClick={() => void confirmDelete(label, () => change(deleteRelationFromDraft(draftData, index)))}
                    >
                      <Icon name="close" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <DraftCreateEntityModal
        isOpen={isAddEntityOpen}
        topics={draftData.topics}
        onClose={() => setIsAddEntityOpen(false)}
        onSubmit={(payload) => change(addEntityToDraft(draftData, payload))}
      />
      <DraftCreateRelationModal
        isOpen={isAddRelationOpen}
        entities={draftData.entities}
        onClose={() => setIsAddRelationOpen(false)}
        onSubmit={(payload) => change(addRelationToDraft(draftData, payload))}
      />
      <DraftCreateTopicModal
        isOpen={isAddTopicOpen}
        entities={draftData.entities}
        onClose={() => setIsAddTopicOpen(false)}
        onSubmit={(payload) => change(addTopicToDraft(draftData, payload))}
      />
      {editingEntityIndex !== null && draftData.entities?.[editingEntityIndex] && (
        <DraftEntityEditorModal
          isOpen
          entity={draftData.entities[editingEntityIndex]}
          entityIndex={editingEntityIndex}
          onClose={() => setEditingEntityIndex(null)}
          onSave={saveEntity}
          onDelete={(index) => change(deleteEntityFromDraft(draftData, index))}
        />
      )}
    </div>
  );
}
