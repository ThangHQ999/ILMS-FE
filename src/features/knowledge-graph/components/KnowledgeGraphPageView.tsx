'use client';

import { graphWriteEndpoint, useGraphSaveGuard } from '@/components/shared/GraphSaveGuard';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useUserRole } from '@/hooks/useUserRole';
import { useTranslations } from 'next-intl';
import { useGraphMode } from '../hooks/useGraphMode';
import { useGraphData } from '../hooks/useGraphData';
import {
  useCreateCourseKnowledgeEdgeMutation,
  useCreateCourseKnowledgeNodeMutation,
  useDeleteCourseKnowledgeEdgeMutation,
  useDeleteCourseKnowledgeNodeMutation,
  useImportKnowledgeGraphMutation,
  useRetryGraphPublicationMutation,
  useUpdateCourseKnowledgeNodeMutation,
  useWithdrawPublishedGraphMutation,
} from '../hooks/useKnowledgeGraphQueries';
import type { ImportKnowledgeGraphRequestDTO } from '../knowledge-graph.schema';
import {
  getStudioCourseOptions,
  deriveTopicDisplayName,
  getPedagogicalDefinition,
  deduplicateParagraphs,
  type StudioCourseOption,
} from '../services/knowledge-graph.service';
import { askOwlAboutConcept } from '@/hooks/useSocraticLessonContext';
import type { KnowledgeNodeData } from '../types';
import { KnowledgeAnalyticsView } from './analytics/KnowledgeAnalyticsView';
import { KnowledgeFocusView } from './focus/KnowledgeFocusView';
import { useAppliedMastery, useMasteryToggle } from '../hooks/useAppliedMastery';
import type { UseMasteryOverlay } from '../model/mastery-overlay';

interface KnowledgeGraphPageViewProps {
  /** Provided by the route and always the same function, so it may be called as a hook. */
  useMastery: UseMasteryOverlay;
  /** Set when another page hosts the graph: the course is fixed and the app chrome is the host's. */
  embeddedCourseId?: string;
  embeddedMaterialId?: string | null;
}

export function KnowledgeGraphPageView({ useMastery, embeddedCourseId, embeddedMaterialId }: KnowledgeGraphPageViewProps) {
  const isEmbedded = Boolean(embeddedCourseId);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations('knowledgeGraph.toolbar');
  const tx = useTranslations('knowledgeGraph.ui');
  const { user, isTeacher, isAdmin } = useUserRole();

  const initialCourseId = embeddedCourseId ?? searchParams.get('courseId');
  const initialMaterialId = embeddedMaterialId ?? searchParams.get('materialId');
  const initialConceptCode = searchParams.get('concept');

  const { isFocus, switchMode } = useGraphMode(!isEmbedded);
  const graphState = useGraphData({
    initialCourseId,
    initialMaterialId,
    initialConceptCode,
  });

  const [courseOptions, setCourseOptions] = useState<StudioCourseOption[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const importGraphMutation = useImportKnowledgeGraphMutation();
  const graphSave = useGraphSaveGuard();
  const createNodeMutation = useCreateCourseKnowledgeNodeMutation();
  const updateNodeMutation = useUpdateCourseKnowledgeNodeMutation();
  const deleteNodeMutation = useDeleteCourseKnowledgeNodeMutation();
  const createEdgeMutation = useCreateCourseKnowledgeEdgeMutation();
  const deleteEdgeMutation = useDeleteCourseKnowledgeEdgeMutation();
  const withdrawMutation = useWithdrawPublishedGraphMutation();
  const retryPubMutation = useRetryGraphPublicationMutation();

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    void getStudioCourseOptions(user.id)
      .then((list) => {
        if (active) setCourseOptions(list);
      })
      .catch(() => {
        // Optional dropdown: keep empty if endpoint unavailable
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const activePublishedSummary = useMemo(() => {
    if (!graphState.selectedMaterialId) return null;
    return (
      graphState.publishedGraphs.find(
        (g) => g.materialId === graphState.selectedMaterialId
      ) ?? null
    );
  }, [graphState.publishedGraphs, graphState.selectedMaterialId]);

  const { isOn: isMasteryOn, toggle: toggleMastery } = useMasteryToggle();
  const overlay = useMastery(graphState.selectedCourseId || activePublishedSummary?.courseId || null);
  const masteryView = useAppliedMastery({
    overlay,
    isOn: isMasteryOn,
    nodes: graphState.nodesData,
    edges: graphState.edgesData,
    flowNodes: graphState.rawNodes,
    flowEdges: graphState.rawEdges,
  });
  const mastery = { ...masteryView, overlay, isOn: isMasteryOn, toggle: toggleMastery };

  const syncScopeUrl = useCallback(
    (nextCourseId: string | null, nextMaterialId: string | null) => {
      // The host page owns its address.
      if (isEmbedded) return;
      const next = new URLSearchParams(searchParams.toString());
      if (nextCourseId) next.set('courseId', nextCourseId);
      else next.delete('courseId');
      if (nextMaterialId) next.set('materialId', nextMaterialId);
      else next.delete('materialId');
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [isEmbedded, pathname, router, searchParams]
  );

  const handleSelectCourse = useCallback(
    (courseId: string | null) => {
      graphState.setSelectedCourseId(courseId);
      graphState.setSelectedMaterialId(null);
      syncScopeUrl(courseId, null);
    },
    [graphState, syncScopeUrl]
  );

  const handleSelectMaterial = useCallback(
    (materialId: string | null) => {
      graphState.setSelectedMaterialId(materialId);
      syncScopeUrl(graphState.selectedCourseId, materialId);
    },
    [graphState, syncScopeUrl]
  );

  // Lưu toàn bộ đồ thị phẳng (nodes + edges) qua Spring Boot POST /api/v1/knowledge-graphs/courses/{courseId}/import-json
  const handleSaveCourseGraph = useCallback(async () => {
    const courseId = graphState.selectedCourseId;
    if (!courseId) {
      showToast(tx('chooseCourseFirst'));
      return;
    }

    const payload: ImportKnowledgeGraphRequestDTO = {
      title: graphState.graphTitle || tx('courseGraphTitle'),
      description: tx('courseGraphNote'),
      nodes: graphState.nodesData.map((n) => ({
        id: n.id,
        ...(n.storedCanonicalCode ? { canonicalCode: n.storedCanonicalCode } : {}),
        label: n.label || n.id,
        level: (n.level as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED') || 'BEGINNER',
        category: n.category || 'Chung',
        description: n.description || n.definitionText || '',
        prerequisites: n.prerequisites || [],
      })),
      edges: graphState.edgesData.map((e) => ({
        source: e.source,
        target: e.target,
        relation: e.rawRelation || 'PREREQUISITE',
      })),
    };

    try {
      const result = await graphSave.run({
        endpoint: graphWriteEndpoint(courseId, 'import-json'),
        body: payload,
        save: (body) => importGraphMutation.mutateAsync({ courseId, payload: body }),
      });
      if (result.status !== 'saved') return;
      showToast(
        tx('toastGraphSaved', { nodes: result.value.totalNodes ?? graphState.nodesData.length, edges: result.value.totalEdges ?? graphState.edgesData.length })
      );
      graphState.resetDraftChanges();
      graphState.refetch();
    } catch (err) {
      showToast(err instanceof Error ? err.message : tx('saveFailed'));
    }
  }, [graphState, importGraphMutation, graphSave, showToast]);

  // Thêm Node trực tiếp qua POST /api/v1/knowledge-graphs/courses/{courseId}/nodes
  const handleAddNode = useCallback(
    (newNode: KnowledgeNodeData) => {
      const courseId = graphState.selectedCourseId;
      if (!courseId) {
        showToast(t('chooseCourseToEdit'));
        return;
      }
      graphState.addNode(newNode);
      {
        createNodeMutation.mutate(
          {
            courseId,
            payload: {
              id: newNode.id,
              label: newNode.label,
              description: newNode.description || newNode.definitionText || '',
              level: (newNode.level as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED') || 'BEGINNER',
              category: newNode.category || 'Chung',
              prerequisites: newNode.prerequisites || [],
            },
          },
          {
            onSuccess: () => {
              showToast(tx('toastConceptAdded', { name: newNode.label }));
            },
            onError: (err) => {
              showToast(err instanceof Error ? err.message : tx('addNodeFailed'));
            },
          }
        );
      }
    },
    [createNodeMutation, graphState, showToast, t]
  );

  // Sửa Node trực tiếp qua PUT /api/v1/knowledge-graphs/courses/{courseId}/nodes/{nodeId}
  const handleUpdateNode = useCallback(
    (id: string, updates: Partial<KnowledgeNodeData>) => {
      const courseId = graphState.selectedCourseId;
      if (!courseId) {
        showToast(t('chooseCourseToEdit'));
        return;
      }
      graphState.updateNode(id, updates);
      {
        updateNodeMutation.mutate(
          {
            courseId,
            nodeId: id,
            payload: {
              label: updates.label,
              description: updates.description || updates.definitionText,
              level: updates.level as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | undefined,
              category: updates.category,
              prerequisites: updates.prerequisites,
            },
          },
          {
            onSuccess: () => {
              showToast(tx('toastConceptUpdated', { name: updates.label || id }));
            },
            onError: (err) => {
              showToast(err instanceof Error ? err.message : tx('updateNodeFailed'));
            },
          }
        );
      }
    },
    [graphState, showToast, updateNodeMutation, t]
  );

  // Xóa Node trực tiếp qua DELETE /api/v1/knowledge-graphs/courses/{courseId}/nodes/{nodeId}
  const handleDeleteNode = useCallback(
    (id: string) => {
      const courseId = graphState.selectedCourseId;
      if (!courseId) {
        showToast(t('chooseCourseToEdit'));
        return;
      }
      graphState.deleteNode(id);
      {
        deleteNodeMutation.mutate(
          { courseId, nodeId: id },
          {
            onSuccess: () => {
              showToast(tx('toastDeleted'));
            },
            onError: (err) => {
              showToast(err instanceof Error ? err.message : tx('deleteNodeFailed'));
            },
          }
        );
      }
    },
    [deleteNodeMutation, graphState, showToast, t]
  );

  // Thêm Cạnh trực tiếp qua POST /api/v1/knowledge-graphs/courses/{courseId}/edges
  const handleConnectNodes = useCallback(
    (source: string, target: string, rawRelation?: string, label?: string) => {
      const courseId = graphState.selectedCourseId;
      if (!courseId) {
        showToast(t('chooseCourseToEdit'));
        return;
      }
      graphState.addEdge(source, target, rawRelation, label);
      {
        createEdgeMutation.mutate(
          {
            courseId,
            payload: {
              source,
              target,
              relation: (rawRelation || 'PREREQUISITE').toUpperCase(),
            },
          },
          {
            onSuccess: () => {
              showToast(tx('toastRelationSaved'));
            },
            onError: (err) => {
              showToast(err instanceof Error ? err.message : tx('addEdgeFailed'));
            },
          }
        );
      }
    },
    [createEdgeMutation, graphState, showToast, t]
  );

  const handleWithdrawPublication = useCallback(
    (materialId: string, publicationId: string, reason?: string) => {
      withdrawMutation.mutate(
        { materialId, publicationId, reason },
        {
          onSuccess: () => {
            showToast(tx('toastWithdrawn'));
            graphState.setSelectedMaterialId(null);
            graphState.refetch();
          },
          onError: (err) => {
            showToast(
              err instanceof Error ? err.message : tx('withdrawFailed')
            );
          },
        }
      );
    },
    [graphState, showToast, withdrawMutation]
  );

  const handleRetryPublication = useCallback(
    (publicationId: string) => {
      retryPubMutation.mutate(publicationId, {
        onSuccess: () => {
          showToast(tx('toastRetrySent'));
          graphState.refetch();
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : tx('retryFailed')
          );
        },
      });
    },
    [graphState, retryPubMutation, showToast]
  );

  const handleFocusAskAi = useCallback(
    (node: KnowledgeNodeData) => {
      const courseId =
        graphState.selectedCourseId || activePublishedSummary?.courseId || undefined;
      const rawDef =
        (typeof graphState.conceptDetail?.definition === 'string'
          ? graphState.conceptDetail.definition
          : (graphState.conceptDetail?.definition as unknown as { content?: string })?.content) ||
        graphState.conceptDetail?.description ||
        node.definitionText ||
        node.description ||
        getPedagogicalDefinition(node.label, node.topic || node.materialTitle);
      const definition = deduplicateParagraphs(rawDef);

      askOwlAboutConcept({
        id: node.id,
        label: node.label,
        definition,
        materialTitle: node.materialTitle,
        topic: deriveTopicDisplayName(node.topic || node.materialTitle),
        courseId,
        courseName: graphState.graphTitle,
        processes:
          graphState.conceptDetail?.processes && graphState.conceptDetail.processes.length > 0
            ? graphState.conceptDetail.processes
            : node.processes,
        exercises:
          graphState.conceptDetail?.exercises && graphState.conceptDetail.exercises.length > 0
            ? graphState.conceptDetail.exercises
            : node.exercises,
        examples:
          graphState.conceptDetail?.examples && graphState.conceptDetail.examples.length > 0
            ? graphState.conceptDetail.examples
            : node.examples,
      });
    },
    [
      activePublishedSummary?.courseId,
      graphState.conceptDetail,
      graphState.graphTitle,
      graphState.selectedCourseId,
    ]
  );

  const canManageGraph = isTeacher || isAdmin;
  const userFullName =
    user?.firstName || user?.lastName
      ? `${user.lastName || ''} ${user.firstName || ''}`.trim()
      : '';


  if (isFocus) {
    const focusView = (
      <KnowledgeFocusView
        isLoading={graphState.isLoading}
        userFullName={userFullName}
        courseId={graphState.selectedCourseId}
        courseOptions={courseOptions}
        nodesData={graphState.nodesData}
        edgesData={graphState.edgesData}
        rawNodes={graphState.rawNodes}
        rawEdges={graphState.rawEdges}
        mastery={mastery}
        selectedNodeId={graphState.selectedNodeId}
        selectedNode={graphState.selectedNode}
        conceptDetail={graphState.conceptDetail}
        isConceptDetailLoading={graphState.isConceptDetailLoading}
        onSelectNode={graphState.setSelectedNodeId}
        hoveredNodeId={graphState.hoveredNodeId}
        onHoverNode={graphState.setHoveredNodeId}
        onAskAiTutor={handleFocusAskAi}
        onExitFocus={() => switchMode('analytics')}
        onRefetch={graphState.refetch}
      />
    );
    // Inside a host page the full screen has to cover that page.
    return isEmbedded ? <div className="fixed inset-0 z-[60]">{focusView}</div> : focusView;
  }

  return (
    <>
    {graphSave.dialog}
    <KnowledgeAnalyticsView
      isEmbedded={isEmbedded}
      userFullName={userFullName}
      canManageGraph={canManageGraph}
      graphTitle={graphState.graphTitle}
      courseOptions={courseOptions}
      publishedGraphs={graphState.publishedGraphs}
      selectedCourseId={graphState.selectedCourseId}
      onSelectCourse={handleSelectCourse}
      selectedMaterialId={graphState.selectedMaterialId}
      onSelectMaterial={handleSelectMaterial}
      isLoading={graphState.isLoading}
      isFetching={graphState.isFetching}
      isError={graphState.isError}
      onRefetch={graphState.refetch}
      conceptDetail={graphState.conceptDetail}
      isConceptDetailLoading={graphState.isConceptDetailLoading}
      activePublicationId={activePublishedSummary?.publicationId ?? null}
      activePublicationStatus={activePublishedSummary?.status ?? null}
      isWithdrawing={withdrawMutation.isPending}
      isRetryingPublication={retryPubMutation.isPending}
      onWithdrawPublication={handleWithdrawPublication}
      onRetryPublication={handleRetryPublication}
      onSaveCourseGraph={handleSaveCourseGraph}
      isSavingCourseGraph={importGraphMutation.isPending || graphSave.isBusy}
      externalToastMessage={toastMessage}
      nodesData={graphState.nodesData}
      allNodesData={graphState.allNodesData}
      mastery={mastery}
      edgesData={graphState.edgesData}
      showAuxiliaryNodes={graphState.showAuxiliaryNodes}
      onToggleAuxiliaryNodes={graphState.onToggleAuxiliaryNodes}
      auxiliaryCount={graphState.auxiliaryCount}
      rawNodes={graphState.rawNodes}
      rawEdges={graphState.rawEdges}
      selectedNodeId={graphState.selectedNodeId}
      selectedNode={graphState.selectedNode}
      onSelectNode={graphState.setSelectedNodeId}
      hoveredNodeId={graphState.hoveredNodeId}
      onHoverNode={graphState.setHoveredNodeId}
      filterCategory={graphState.filterCategory}
      onSelectCategory={graphState.setFilterCategory}
      searchQuery={graphState.searchQuery}
      onSearchChange={graphState.setSearchQuery}
      depth={graphState.depth}
      onDepthChange={graphState.setDepth}
      isSmartDimActive={graphState.isSmartDimActive}
      onToggleSmartDim={() =>
        graphState.setIsSmartDimActive(!graphState.isSmartDimActive)
      }
      isEditMode={graphState.isEditMode}
      onToggleEditMode={() => graphState.setIsEditMode(!graphState.isEditMode)}
      activeTool={graphState.activeTool}
      onSelectTool={graphState.setActiveTool}
      layoutMode={graphState.layoutMode}
      onLayoutModeChange={graphState.setLayoutMode}
      onAddNode={handleAddNode}
      onUpdateNode={handleUpdateNode}
      onDeleteNode={handleDeleteNode}
      onConnectNodes={handleConnectNodes}
      hasUnsavedChanges={graphState.hasUnsavedChanges}
      unsavedCount={graphState.unsavedCount}
      onResetDraftChanges={graphState.resetDraftChanges}
      onSwitchToFocus={() => switchMode('focus')}
    />
    </>
  );
}
