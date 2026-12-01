'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { CustomSelect } from '@/components/shared';
import type { PublishedGraphSummary } from '../../knowledge-graph.schema';
import type { GraphViewMode } from '../../hooks/useGraphViewMode';
import type { StudioCourseOption } from '../../services/knowledge-graph.service';
import type { LayoutMode } from '../../types';

const VIEWS: { mode: GraphViewMode; icon: string }[] = [
  { mode: 'scene', icon: 'view_in_ar' },
  { mode: 'flat', icon: 'account_tree' },
  { mode: 'table', icon: 'table_rows' },
];

interface GraphToolbarProps {
  nodeCount: number;
  edgeCount: number;
  isRefreshing: boolean;
  courseOptions: StudioCourseOption[];
  publishedGraphs: PublishedGraphSummary[];
  selectedCourseId: string | null;
  selectedMaterialId: string | null;
  onSelectCourse: (id: string | null) => void;
  onSelectMaterial: (id: string | null) => void;
  view: GraphViewMode;
  isSceneAvailable: boolean;
  onSelectView: (view: GraphViewMode) => void;
  layoutMode: LayoutMode;
  onLayoutModeChange: (mode: LayoutMode) => void;
  canManageGraph: boolean;
  isEditMode: boolean;
  onToggleEditMode: () => void;
  isSaving: boolean;
  onSave?: () => void;
  onOpenPath: () => void;
  onOpenImport: () => void;
  onOpenAiCheck: () => void;
  onExport: () => void;
  onFullscreen: () => void;
  /** The host page already names the course. */
  isCourseFixed?: boolean;
}

const SECONDARY =
  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-secondary px-3 py-2 text-xs font-semibold text-secondary-foreground hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50';

function Icon({ name }: { name: string }) {
  return <span className="material-symbols-outlined text-[17px]" aria-hidden="true">{name}</span>;
}

export function GraphToolbar(props: GraphToolbarProps) {
  const t = useTranslations('knowledgeGraph.toolbar');
  const hasNodes = props.nodeCount > 0;
  const canEdit = Boolean(props.selectedCourseId);

  return (
    <div className="flex flex-col gap-2.5 rounded-3xl bg-surface p-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-1 whitespace-nowrap text-base font-bold text-foreground">{t('title')}</h1>
        {!props.isCourseFixed && (
        <CustomSelect<string>
          variant="pill"
          value={props.selectedCourseId ?? ''}
          onChange={(value) => props.onSelectCourse(value || null)}
          options={[
            { value: '', label: t('allPublished') },
            ...props.courseOptions.map((c) => ({
              value: c.courseId,
              label: c.className ? `${c.name} (${c.className})` : c.name,
            })),
          ]}
          className="w-52"
        />
        )}
        <CustomSelect<string>
          variant="pill"
          value={props.selectedMaterialId ?? ''}
          onChange={(value) => props.onSelectMaterial(value || null)}
          options={[
            { value: '', label: props.selectedCourseId ? t('wholeCourse') : t('chooseDocument') },
            ...props.publishedGraphs.map((g) => ({ value: g.materialId, label: g.title })),
          ]}
          className="w-52"
        />
        <p className="whitespace-nowrap text-xs text-muted-foreground" aria-live="polite">
          {props.isRefreshing ? t('refreshing') : t('counts', { nodes: props.nodeCount, edges: props.edgeCount })}
        </p>

        <div role="group" aria-label={t('viewLabel')} className="ml-auto flex rounded-full bg-secondary p-1">
          {VIEWS.map(({ mode, icon }) => (
            <button
              key={mode}
              type="button"
              aria-pressed={props.view === mode}
              disabled={mode === 'scene' && !props.isSceneAvailable}
              onClick={() => props.onSelectView(mode)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-40 ${
                props.view === mode ? 'bg-primary-container text-primary-on-container' : 'text-muted-foreground'
              }`}
            >
              <Icon name={icon} />
              {t(`view.${mode}`)}
            </button>
          ))}
        </div>
        {hasNodes && (
          <button type="button" onClick={props.onFullscreen} className={SECONDARY} title={t('fullscreenHint')}>
            <Icon name="fullscreen" />
            {t('fullscreen')}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {props.view === 'flat' && (
          <CustomSelect<LayoutMode>
            variant="pill"
            value={props.layoutMode}
            onChange={props.onLayoutModeChange}
            options={[
              { value: 'force', label: t('layout.force') },
              { value: 'hierarchical', label: t('layout.hierarchical') },
              { value: 'circular', label: t('layout.circular') },
            ]}
            className="w-44"
          />
        )}
        {props.nodeCount >= 2 && (
          <button type="button" onClick={props.onOpenPath} className={SECONDARY}>
            <Icon name="route" />
            {t('path')}
          </button>
        )}
        {hasNodes && (
          <button type="button" onClick={props.onExport} className={SECONDARY}>
            <Icon name="download" />
            {t('exportJson')}
          </button>
        )}

        {props.canManageGraph && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button type="button" onClick={props.onOpenImport} className={SECONDARY}>
              <Icon name="add_chart" />
              {t('importJson')}
            </button>
            <button type="button" onClick={props.onOpenAiCheck} className={SECONDARY}>
              <Icon name="auto_awesome" />
              {t('aiCheck')}
            </button>
            <Link href="/materials/tasks" className={SECONDARY}>
              <Icon name="fact_check" />
              {t('manageAi')}
            </Link>
            <button
              type="button"
              onClick={props.onToggleEditMode}
              aria-pressed={props.isEditMode}
              disabled={!canEdit}
              title={canEdit ? undefined : t('chooseCourseToEdit')}
              className={props.isEditMode ? `${SECONDARY} !bg-warning-container !text-warning-on-container` : SECONDARY}
            >
              <Icon name="edit" />
              {props.isEditMode ? t('editing') : t('edit')}
            </button>
            {props.onSave && (
              <button
                type="button"
                onClick={props.onSave}
                disabled={props.isSaving || !canEdit}
                title={canEdit ? undefined : t('chooseCourseToEdit')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-success-container px-4 py-2 text-xs font-bold text-success-on-container disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Icon name="save" />
                {props.isSaving ? t('saving') : t('save')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
