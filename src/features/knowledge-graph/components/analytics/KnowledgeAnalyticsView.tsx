'use client';

import { useTranslations } from 'next-intl';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { DashboardSidebar } from '@/features/dashboard/components/DashboardSidebar';
import { DashboardHeader } from '@/features/dashboard/components/DashboardHeader';
import { GraphCanvas } from '../canvas/GraphCanvas';
import { Graph3DView } from '../scene3d/Graph3DView';
import { useGraphViewMode, type GraphViewMode } from '../../hooks/useGraphViewMode';
import { GraphToolbar } from './GraphToolbar';
import { MasteryBar } from '../mastery/MasteryBar';
import { LearningPathPanel } from '../mastery/LearningPathPanel';
import { MasteryDetail } from '../mastery/MasteryDetail';
import { StudyConceptButton } from '../StudyConceptButton';
import type { MasteryViewState } from '../../hooks/useAppliedMastery';
import { GraphFilterBar } from './GraphFilterBar';
import { NodeInspectorPanel } from './NodeInspectorPanel';
import { KnowledgeMatrixTable } from './KnowledgeMatrixTable';
import { ShortestPathModal } from './ShortestPathModal';
import { EditFloatingPalette } from './EditFloatingPalette';
import { QuickAddNodeModal } from './QuickAddNodeModal';
import { QuickConnectModal } from './QuickConnectModal';
import { ImportJsonGraphModal } from './ImportJsonGraphModal';
import { GraphAiRepairModal } from './GraphAiRepairModal';
import type {
  KnowledgeNodeData,
  KnowledgeEdgeData,
  KnowledgeCategory,
  EditTool,
  LayoutMode,
  ShortestPathResult,
} from '../../types';
import type {
  ConceptDetail,
  PublishedGraphSummary,
} from '../../knowledge-graph.schema';
import type { StudioCourseOption } from '../../services/knowledge-graph.service';
import type { Node, Edge } from '@xyflow/react';

interface KnowledgeAnalyticsViewProps {
  mastery: MasteryViewState;
  /** Shown inside another page, without sidebar and header. */
  isEmbedded?: boolean;
  userFullName?: string;
  canManageGraph?: boolean;
  graphTitle?: string;
  courseOptions?: StudioCourseOption[];
  publishedGraphs?: PublishedGraphSummary[];
  selectedCourseId?: string | null;
  onSelectCourse?: (courseId: string | null) => void;
  selectedMaterialId?: string | null;
  onSelectMaterial?: (materialId: string | null) => void;
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  onRefetch?: () => void;
  conceptDetail?: ConceptDetail | null;
  isConceptDetailLoading?: boolean;
  activePublicationId?: string | null;
  activePublicationStatus?: string | null;
  isStartingDraft?: boolean;
  isWithdrawing?: boolean;
  isRetryingPublication?: boolean;
  onStartDraftEdit?: (materialId: string) => void;
  onWithdrawPublication?: (materialId: string, publicationId: string, reason?: string) => void;
  onRetryPublication?: (publicationId: string) => void;
  externalToastMessage?: string | null;
  nodesData: KnowledgeNodeData[];
  edgesData?: KnowledgeEdgeData[];
  rawNodes: Node<KnowledgeNodeData>[];
  rawEdges: Edge[];
  selectedNodeId: string | null;
  selectedNode: KnowledgeNodeData | null;
  onSelectNode: (id: string | null) => void;
  hoveredNodeId: string | null;
  onHoverNode: (id: string | null) => void;
  filterCategory: KnowledgeCategory;
  onSelectCategory: (cat: KnowledgeCategory) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  depth: number;
  onDepthChange: (d: number) => void;
  isSmartDimActive: boolean;
  onToggleSmartDim: () => void;
  showAuxiliaryNodes?: boolean;
  onToggleAuxiliaryNodes?: () => void;
  auxiliaryCount?: number;
  allNodesData?: KnowledgeNodeData[];
  isEditMode: boolean;
  onToggleEditMode: () => void;
  activeTool: EditTool;
  onSelectTool: (tool: EditTool) => void;
  layoutMode: LayoutMode;
  onLayoutModeChange: (mode: LayoutMode) => void;
  onAddNode: (node: KnowledgeNodeData) => void;
  onUpdateNode: (id: string, updates: Partial<KnowledgeNodeData>) => void;
  onDeleteNode: (id: string) => void;
  onConnectNodes: (source: string, target: string, rawRelation?: string, label?: string) => void;
  hasUnsavedChanges?: boolean;
  unsavedCount?: number;
  onResetDraftChanges?: () => void;
  onSaveCourseGraph?: () => void;
  isSavingCourseGraph?: boolean;
  onSwitchToFocus: () => void;
}

export function KnowledgeAnalyticsView({
  mastery,
  isEmbedded = false,
  userFullName = '',
  canManageGraph = false,
  graphTitle,
  courseOptions = [],
  publishedGraphs = [],
  selectedCourseId = null,
  onSelectCourse,
  selectedMaterialId = null,
  onSelectMaterial,
  isLoading = false,
  isFetching = false,
  isError = false,
  onRefetch,
  conceptDetail = null,
  isConceptDetailLoading = false,
  activePublicationId = null,
  activePublicationStatus = null,
  isStartingDraft = false,
  isWithdrawing = false,
  isRetryingPublication = false,
  onStartDraftEdit,
  onWithdrawPublication,
  onRetryPublication,
  externalToastMessage = null,
  nodesData,
  edgesData = [],
  rawNodes,
  rawEdges,
  selectedNodeId,
  selectedNode,
  onSelectNode,
  hoveredNodeId,
  onHoverNode,
  filterCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  depth,
  onDepthChange,
  isSmartDimActive,
  onToggleSmartDim,
  showAuxiliaryNodes = false,
  onToggleAuxiliaryNodes,
  auxiliaryCount = 0,
  allNodesData = [],
  isEditMode = false,
  onToggleEditMode,
  activeTool = 'select',
  onSelectTool,
  layoutMode,
  onLayoutModeChange,
  onAddNode,
  onUpdateNode,
  onDeleteNode,
  onConnectNodes,
  hasUnsavedChanges = false,
  unsavedCount = 0,
  onResetDraftChanges,
  onSaveCourseGraph,
  isSavingCourseGraph = false,
  onSwitchToFocus,
}: KnowledgeAnalyticsViewProps) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useSidebarCollapsed();
  const [isInspectorCollapsed, setIsInspectorCollapsed] = useState(false);
  const { mode: viewMode, selectMode, isSceneAvailable, disableScene } = useGraphViewMode();
  // Editing tools only exist on the flat canvas.
  const view: GraphViewMode = isEditMode && viewMode === 'scene' ? 'flat' : viewMode;
  const [graphViewBeforeTable, setGraphViewBeforeTable] = useState<GraphViewMode>('flat');
  const handleSelectView = (next: GraphViewMode) => {
    if (next === 'scene' && isEditMode) onToggleEditMode();
    if (next === 'table' && view !== 'table') setGraphViewBeforeTable(view);
    selectMode(next);
  };
  const [isPathModalOpen, setIsPathModalOpen] = useState(false);
  const [highlightPathIds, setHighlightPathIds] = useState<string[] | null>(null);
  // A learning path takes precedence over the shortest-path highlight.
  const learningWay = mastery.placed?.nodeIds.length ? mastery.placed : null;
  // While a path is open it takes the side column, even a collapsed one.
  const isPathOpen = Boolean(mastery.overlay.learningPath?.targetCode);
  const studyCode = selectedNode
    ? mastery.applied?.codeByNodeId.get(selectedNode.id) ?? selectedNode.storedCanonicalCode ?? selectedNode.canonicalCode
    : undefined;
  const [isImportJsonModalOpen, setIsImportJsonModalOpen] = useState(false);
  const [isAiRepairModalOpen, setIsAiRepairModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const tx = useTranslations('knowledgeGraph.ui');

  // Quick CRUD States
  const [isAddNodeModalOpen, setIsAddNodeModalOpen] = useState(false);
  const [addNodePosition, setAddNodePosition] = useState<{ x: number; y: number } | null>(null);
  const [editingNode, setEditingNode] = useState<KnowledgeNodeData | null>(null);

  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [connectSourceNode, setConnectSourceNode] = useState<KnowledgeNodeData | null>(null);
  const [connectTargetNode, setConnectTargetNode] = useState<KnowledgeNodeData | null>(null);
  const [connectPendingNodeId, setConnectPendingNodeId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const connectPendingLabel = React.useMemo(() => {
    if (!connectPendingNodeId) return null;
    return nodesData.find((n) => n.id === connectPendingNodeId)?.label || connectPendingNodeId;
  }, [connectPendingNodeId, nodesData]);

  const handleCanvasAddNodeAtPosition = (pos: { x: number; y: number }) => {
    setAddNodePosition(pos);
    setEditingNode(null);
    setIsAddNodeModalOpen(true);
  };

  const handleSubmitNodeModal = (data: Partial<KnowledgeNodeData>) => {
    if (editingNode) {
      onUpdateNode?.(editingNode.id, data);
      showToast(tx('toastConceptUpdated', { name: data.label || editingNode.label }));
    } else {
      const newNode = data as KnowledgeNodeData;
      onAddNode?.(newNode);
      showToast(tx('toastConceptAdded', { name: newNode.label }));
    }
  };

  const handleTriggerConnect = (sourceId: string, targetId: string) => {
    const sNode = nodesData.find((n) => n.id === sourceId) || null;
    const tNode = nodesData.find((n) => n.id === targetId) || null;
    if (sNode && tNode) {
      setConnectSourceNode(sNode);
      setConnectTargetNode(tNode);
      setIsConnectModalOpen(true);
    }
  };

  const handleConfirmConnect = (relationType: string, label: string) => {
    if (connectSourceNode && connectTargetNode) {
      onConnectNodes?.(connectSourceNode.id, connectTargetNode.id, relationType, label);
      showToast(tx('toastLinked', { label, from: connectSourceNode.label, to: connectTargetNode.label }));
      setConnectPendingNodeId(null);
    }
  };

  const handleConfirmPath = (result: ShortestPathResult) => {
    setHighlightPathIds(result.pathIds);
    showToast(
      tx('toastPath', { count: result.stepsCount, time: result.totalTimeEstimate })
    );
  };

  // Keyboard shortcut: Press F to toggle Fullscreen Canvas view
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'f' || e.key === 'F') {
        if (nodesData.length > 0 && onSwitchToFocus) {
          e.preventDefault();
          onSwitchToFocus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nodesData.length, onSwitchToFocus]);

  const handleExportJson = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify({ nodes: nodesData, edges: edgesData }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `knowledge_graph_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast(tx('toastExported'));
  };

  const visibleToast = externalToastMessage || toastMessage;

  return (
    <div className={`font-sans text-foreground ${isEmbedded ? '' : 'min-h-screen bg-background'}`}>
      {visibleToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900/95 dark:bg-white/95 text-white dark:text-slate-900 px-5 py-3 rounded-2xl shadow-xl text-xs font-semibold flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-emerald-400 dark:text-emerald-600">
            check_circle
          </span>
          <span>{visibleToast}</span>
        </div>
      )}

      {/* 1. Global Navigation Sidebar */}
      {!isEmbedded && (
      <DashboardSidebar
        isFocus={false}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
      />

      )}

      {/* 2. Global Top Header */}
      {!isEmbedded && (
      <DashboardHeader
        isFocus={false}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleMode={onSwitchToFocus}
        userFullName={userFullName}
      />
      )}

      {/* 3. Main Stage Content */}
      <div
        className={
          isEmbedded
            ? 'xl:flex xl:h-[1040px] xl:flex-col xl:overflow-hidden'
            : `pt-20 px-4 sm:px-6 pb-4 transition-all duration-300 xl:flex xl:h-dvh xl:flex-col xl:overflow-hidden ${
                isSidebarCollapsed ? 'md:pl-[96px]' : 'md:pl-[280px]'
              }`
        }
      >
        <div className="mx-auto flex w-full max-w-[1920px] flex-col gap-3 xl:min-h-0 xl:flex-1">
          <GraphToolbar
            nodeCount={nodesData.length}
            edgeCount={mastery.sceneEdges.length}
            isRefreshing={isFetching && !isLoading}
            courseOptions={courseOptions}
            publishedGraphs={publishedGraphs}
            selectedCourseId={selectedCourseId}
            selectedMaterialId={selectedMaterialId}
            onSelectCourse={(id) => onSelectCourse?.(id)}
            onSelectMaterial={(id) => onSelectMaterial?.(id)}
            view={view}
            isSceneAvailable={isSceneAvailable}
            onSelectView={handleSelectView}
            layoutMode={layoutMode}
            onLayoutModeChange={onLayoutModeChange}
            canManageGraph={canManageGraph}
            isEditMode={isEditMode}
            onToggleEditMode={onToggleEditMode}
            isSaving={isSavingCourseGraph}
            onSave={onSaveCourseGraph}
            onOpenPath={() => setIsPathModalOpen(true)}
            onOpenImport={() => setIsImportJsonModalOpen(true)}
            onOpenAiCheck={() => setIsAiRepairModalOpen(true)}
            onExport={handleExportJson}
            onFullscreen={onSwitchToFocus}
            isCourseFixed={isEmbedded}
          />

          <MasteryBar
            overlay={mastery.overlay}
            applied={mastery.applied}
            isOn={mastery.isOn}
            onToggle={mastery.toggle}
            onSelectNode={onSelectNode}
          />

          {/* 7-State Matrix for Main Stage */}
          {isLoading ? (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 animate-pulse">
              <div className="xl:col-span-8 h-[640px] rounded-3xl bg-white dark:bg-[#1E1F20]" />
              <div className="xl:col-span-4 h-[640px] rounded-3xl bg-white dark:bg-[#1E1F20]" />
            </div>
          ) : isError ? (
            <div className="bg-white dark:bg-[#1E1F20] rounded-3xl p-12 text-center flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <span className="material-symbols-outlined text-[30px]">cloud_off</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-[#E3E3E3]">
                {tx('loadFailed')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#C4C7C5] max-w-md">
                {tx('loadFailedHint')}
              </p>
              <button
                type="button"
                onClick={() => onRefetch?.()}
                className="px-5 py-2.5 rounded-full bg-[#0B57D0] text-white text-xs font-bold cursor-pointer hover:bg-blue-700"
              >
                {tx('retry')}
              </button>
            </div>
          ) : nodesData.length === 0 ? (
            <div className="bg-white dark:bg-[#1E1F20] rounded-3xl p-14 text-center flex flex-col items-center gap-3">
              <div className="w-16 h-16 rounded-3xl bg-[#D3E3FD] dark:bg-[#162B4D] text-[#041E49] dark:text-[#A8C7FA] flex items-center justify-center">
                <span className="material-symbols-outlined text-[34px]">hub</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-[#E3E3E3]">
                {tx('emptyTitle')}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-[#C4C7C5] max-w-lg">
                {canManageGraph
                  ? tx('emptyTeacher')
                  : tx('emptyStudent')}
              </p>
              {canManageGraph && (
                <Link
                  href="/materials/tasks"
                  className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0B57D0] hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">cloud_upload</span>
                  <span>{tx('openCentre')}</span>
                </Link>
              )}
            </div>
          ) : view !== 'table' ? (
            <div className="grid grid-cols-1 gap-3 xl:min-h-0 xl:flex-1 xl:grid-cols-12 xl:grid-rows-1">
              {/* Left Canvas Column */}
              <div
                className={`flex flex-col gap-3 transition-all duration-300 xl:min-h-0 ${
                  isInspectorCollapsed && !isPathOpen ? 'xl:col-span-12' : 'xl:col-span-8'
                }`}
              >
                <GraphFilterBar
                  searchQuery={searchQuery}
                  onSearchChange={onSearchChange}
                  selectedCategory={filterCategory}
                  onSelectCategory={onSelectCategory}
                  depth={depth}
                  onDepthChange={onDepthChange}
                  isSmartDimActive={isSmartDimActive}
                  onToggleSmartDim={onToggleSmartDim}
                  showAuxiliaryNodes={showAuxiliaryNodes}
                  onToggleAuxiliaryNodes={onToggleAuxiliaryNodes}
                  auxiliaryCount={auxiliaryCount}
                  nodes={nodesData}
                  onSelectNode={(id) => onSelectNode(id)}
                />

                <div className="relative h-[70dvh] min-h-[460px] w-full overflow-hidden rounded-3xl bg-surface shadow-sm xl:h-auto xl:min-h-0 xl:flex-1">
                  {/* Floating Edit Toolbar when isEditMode is active */}
                  {canManageGraph && isEditMode && (
                    <EditFloatingPalette
                      activeTool={activeTool}
                      onSelectTool={onSelectTool}
                      onOpenAddModal={() => {
                        setAddNodePosition(null);
                        setEditingNode(null);
                        setIsAddNodeModalOpen(true);
                      }}
                      onCloseEditMode={onToggleEditMode}
                      connectPendingLabel={connectPendingLabel}
                    />
                  )}

                  {view === 'scene' ? (
                    <Graph3DView
                      nodes={nodesData}
                      edges={mastery.sceneEdges}
                      progress={mastery.progress}
                      selectedNodeId={selectedNodeId}
                      hoveredNodeId={hoveredNodeId}
                      filterCategory={filterCategory}
                      searchQuery={searchQuery}
                      isSmartDimActive={isSmartDimActive}
                      highlightPathIds={learningWay ? learningWay.nodeIds : highlightPathIds}
                      highlightPairs={learningWay?.pairs}
                      onSelectNode={onSelectNode}
                      onHoverNode={onHoverNode}
                      onClearPath={() => setHighlightPathIds(null)}
                      onUnavailable={disableScene}
                    />
                  ) : (
                    <GraphCanvas
                      nodes={mastery.flowNodes}
                      edges={mastery.flowEdges}
                      selectedNodeId={selectedNodeId}
                      onSelectNode={onSelectNode}
                      hoveredNodeId={hoveredNodeId}
                      onHoverNode={onHoverNode}
                      filterCategory={filterCategory}
                      searchQuery={searchQuery}
                      depth={depth}
                      isSmartDimActive={isSmartDimActive}
                      isEditMode={Boolean(canManageGraph && isEditMode)}
                      activeTool={activeTool}
                      layoutMode={layoutMode}
                      onAddNodeAtPosition={handleCanvasAddNodeAtPosition}
                      onDeleteNode={(id) => {
                        onDeleteNode?.(id);
                        showToast(tx('toastDeleted'));
                      }}
                      onConnectNodes={handleTriggerConnect}
                      onConnectStartNodeChange={(id) => setConnectPendingNodeId(id)}
                      highlightPathIds={learningWay ? learningWay.nodeIds : highlightPathIds}
                      highlightPairs={learningWay?.pairs}
                      isFocusMode={false}
                      onOpenAiRepairModal={() => setIsAiRepairModalOpen(true)}
                    />
                  )}

                  {/* Floating Draft Action Bar at Bottom of Canvas */}
                  {canManageGraph && (isEditMode || hasUnsavedChanges) && (
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-900/90 dark:bg-white/95 text-white dark:text-slate-900 shadow-2xl backdrop-blur-md text-xs font-semibold animate-fade-in border border-slate-700 dark:border-slate-200">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                        <span className="font-bold">
                          {hasUnsavedChanges
                            ? tx('draftChanges', { count: unsavedCount })
                            : tx('liveEditing')}
                        </span>
                      </div>

                      <div className="w-[1px] h-4 bg-slate-600 dark:bg-slate-300" />

                      {hasUnsavedChanges && onResetDraftChanges && (
                        <button
                          type="button"
                          onClick={() => {
                            onResetDraftChanges();
                            showToast(tx('toastReverted'));
                          }}
                          className="text-slate-300 dark:text-slate-600 hover:text-white dark:hover:text-black font-semibold cursor-pointer border-none bg-transparent"
                        >
                          {tx('undo')}
                        </button>
                      )}

                      {onSaveCourseGraph ? (
                        <button
                          type="button"
                          disabled={isSavingCourseGraph}
                          onClick={onSaveCourseGraph}
                          className="flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer border-none shadow-xs disabled:opacity-50"
                        >
                          {isSavingCourseGraph ? (
                            <>
                              <span className="material-symbols-outlined text-[15px] animate-spin">sync</span>
                              <span>{tx('saving')}</span>
                            </>
                          ) : (
                            <>
                              <span className="material-symbols-outlined text-[15px]">save</span>
                              <span>{tx('saveCourseGraph')}</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => showToast(tx('toastSavedVisual'))}
                          className="px-3 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer border-none shadow-xs"
                        >
                          {tx('saveChanges')}
                        </button>
                      )}
                    </div>
                  )}

                  {isInspectorCollapsed && (
                    <button
                      onClick={() => setIsInspectorCollapsed(false)}
                      className="absolute right-4 top-4 z-30 bg-white dark:bg-[#1E1F20] px-4 py-2 rounded-full text-[#0B57D0] dark:text-[#A8C7FA] hover:bg-[#F0F4F9] dark:hover:bg-[#282A2C] transition-all flex items-center gap-2 cursor-pointer shadow-sm"
                      title={tx('expandDetail')}
                      type="button"
                    >
                      <span className="material-symbols-outlined text-[20px]">first_page</span>
                      <span className="text-xs font-bold text-slate-800 dark:text-[#E3E3E3] pr-1">
                        {tx('nodeDetail')}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Right Inspector Panel Column */}
              {isPathOpen && (
                <div className="w-full xl:col-span-4 xl:min-h-0">
                  <LearningPathPanel mastery={mastery} onSelectNode={onSelectNode} isDocked />
                </div>
              )}
              {!isPathOpen && !isInspectorCollapsed && (
                <div className="w-full xl:col-span-4 xl:min-h-0 xl:overflow-y-auto">
                  <NodeInspectorPanel
                    node={selectedNode}
                    allNodes={allNodesData.length > 0 ? allNodesData : nodesData}
                    conceptDetail={conceptDetail}
                    isConceptLoading={isConceptDetailLoading}
                    progressSlot={
                      <MasteryDetail
                        overlay={mastery.overlay}
                        applied={mastery.applied}
                        selectedNodeId={selectedNodeId}
                        onSelectNode={onSelectNode}
                      />
                    }
                    studySlot={selectedCourseId && studyCode ? <StudyConceptButton courseId={selectedCourseId} conceptCode={studyCode} /> : undefined}
                    canManageGraph={canManageGraph}
                    selectedMaterialId={selectedMaterialId}
                    selectedCourseId={selectedCourseId}
                    activePublicationId={activePublicationId}
                    activePublicationStatus={activePublicationStatus}
                    isStartingDraft={isStartingDraft}
                    isWithdrawing={isWithdrawing}
                    isRetryingPublication={isRetryingPublication}
                    onSelectNode={(id) => onSelectNode(id)}
                    onStartDraftEdit={onStartDraftEdit}
                    onWithdrawPublication={onWithdrawPublication}
                    onRetryPublication={onRetryPublication}
                    onSwitchToFocus={onSwitchToFocus}
                    onEditNode={(node) => {
                      setEditingNode(node);
                      setAddNodePosition(null);
                      setIsAddNodeModalOpen(true);
                    }}
                    onDeleteNode={(id) => {
                      onDeleteNode?.(id);
                      showToast(tx('toastDeleted'));
                    }}
                    isCollapsed={isInspectorCollapsed}
                    onToggleCollapse={() => setIsInspectorCollapsed(true)}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
              <KnowledgeMatrixTable
                nodes={nodesData}
                progress={mastery.progress}
                selectedNodeId={selectedNodeId}
                onSelectNode={(id) => {
                  onSelectNode(id);
                  selectMode(graphViewBeforeTable);
                }}
                onSwitchToGraph={() => selectMode(graphViewBeforeTable)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Shortest Path Modal */}
      <ShortestPathModal
        isOpen={isPathModalOpen}
        onClose={() => setIsPathModalOpen(false)}
        nodes={nodesData}
        edges={edgesData}
        onConfirmPath={handleConfirmPath}
      />

      {/* Quick Add / Edit Node Modal */}
      <QuickAddNodeModal
        isOpen={isAddNodeModalOpen}
        onClose={() => {
          setIsAddNodeModalOpen(false);
          setEditingNode(null);
          setAddNodePosition(null);
        }}
        onSubmit={handleSubmitNodeModal}
        initialNode={editingNode}
        initialPosition={addNodePosition}
      />

      {/* Quick Connect Modal */}
      <QuickConnectModal
        isOpen={isConnectModalOpen}
        onClose={() => {
          setIsConnectModalOpen(false);
          setConnectSourceNode(null);
          setConnectTargetNode(null);
          setConnectPendingNodeId(null);
        }}
        onSubmit={handleConfirmConnect}
        sourceNode={connectSourceNode}
        targetNode={connectTargetNode}
      />

      {/* Import Knowledge Graph from JSON Modal */}
      <ImportJsonGraphModal
        isOpen={isImportJsonModalOpen}
        onClose={() => setIsImportJsonModalOpen(false)}
        courseOptions={courseOptions}
        currentCourseId={selectedCourseId}
        onSuccess={(_cId, msg) => {
          showToast(msg);
          onRefetch?.();
        }}
      />

      {/* AI Graph Validation & Auto-Repair Modal */}
      <GraphAiRepairModal
        isOpen={isAiRepairModalOpen}
        onClose={() => setIsAiRepairModalOpen(false)}
        courseId={selectedCourseId}
        courseTitle={graphTitle}
        courseOptions={courseOptions}
        currentNodes={nodesData}
        currentEdges={edgesData}
        onApplyRepairedGraph={() => {
          showToast(tx('toastAiApplied'));
          onRefetch?.();
        }}
        onFocusIssueTarget={(targetId, targetType) => {
          if (targetType === 'NODE') {
            onSelectNode(targetId);
            setIsAiRepairModalOpen(false);
          }
        }}
      />
    </div>
  );
}
