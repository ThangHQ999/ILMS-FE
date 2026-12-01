'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useCurrentUser } from '@/features/auth';
import { getCourseClassScopes, type MasteryOverlay } from '@/features/knowledge-graph';
import { useFollowedPath, useFollowPathActions, useGraphHeatmap, useLearningPath, usePrerequisiteLinks, useStartPractice, useStudentClasses } from '@/features/mastery';
import { ApiError } from '@/types/common';

export function useCourseClassScopes() {
  const { data: user } = useCurrentUser();
  return useQuery({
    queryKey: ['knowledge-graph', 'course-class-scopes', user?.id],
    queryFn: () => getCourseClassScopes(user?.id ?? ''),
    enabled: Boolean(user?.id),
  });
}

/**
 * Route-level composition of the knowledge graph and mastery features. A student gets their own
 * mastery with unlocking; someone who teaches the class gets its average and nothing locks.
 */
export function useMasteryOverlay(courseId: string | null): MasteryOverlay {
  const { data: user } = useCurrentUser();
  // A reminder or the dashboard links straight to a path: ?classId=…&path=…
  const params = useSearchParams();
  const [chosen, setChosen] = useState(() => params.get('classId') ?? '');
  const scopes = useCourseClassScopes();
  const studentClasses = useStudentClasses();

  const options = (scopes.data ?? []).filter((item) => item.courseId === courseId);
  const scope = options.find((item) => item.classId === chosen) ?? options[0];
  const isStudent = Boolean(scope && studentClasses.data?.some((item) => item.id === scope.classId));

  // Waiting for the class list keeps a student from first asking for the class average.
  const heatmap = useGraphHeatmap(
    scope?.courseId ?? '',
    scope?.classId ?? '',
    isStudent ? user?.id ?? null : null,
    studentClasses.isSuccess,
  );
  const practice = useStartPractice();
  const prerequisites = usePrerequisiteLinks(scope?.courseId ?? '');
  // The way belongs to one class and course; changing either closes it.
  const scopeKey = `${scope?.classId ?? ''}:${scope?.courseId ?? ''}`;
  const [wanted, setWanted] = useState<{ scopeKey: string; code: string } | null>(null);
  const linked = params.get('path') ?? '';
  const targetCode = !scope || !studentClasses.isSuccess ? null : wanted === null ? linked || null : wanted.scopeKey === scopeKey ? wanted.code || null : null;
  const followed = useFollowedPath(scope?.classId ?? '', scope?.courseId ?? '', isStudent);
  const followActions = useFollowPathActions(scope?.classId ?? '', scope?.courseId ?? '');
  const followedCode = followed.data?.goal?.targetConceptId ?? null;
  // The followed path carries its reviews, so it is read from there rather than previewed.
  const isFollowedShown = targetCode !== null && targetCode === followedCode;
  const preview = useLearningPath(scope?.classId ?? '', scope?.courseId ?? '', followed.isLoading || isFollowedShown ? null : targetCode);
  const shown = isFollowedShown
    ? { data: followed.data?.path ?? undefined, error: followed.error, isFetching: followed.isFetching, refetch: followed.refetch }
    : preview;

  const hasNoGraph = heatmap.error instanceof ApiError && heatmap.error.errorCode === 'KNOWLEDGE_GRAPH_NOT_FOUND';
  const status = !courseId
    ? 'noCourse'
    : scopes.isError || studentClasses.isError || (heatmap.isError && !hasNoGraph)
      ? 'error'
      : scopes.isPending || studentClasses.isPending || heatmap.isLoading
        ? 'loading'
        : !scope
          ? 'noClass'
          : hasNoGraph || !heatmap.data?.nodes.length
            ? 'noGraph'
            : 'ready';

  return {
    status,
    isStudent,
    classes: options.map((item) => ({ key: item.classId, label: item.className })),
    classKey: scope?.classId ?? '',
    onSelectClass: setChosen,
    onRetry: () => {
      void scopes.refetch();
      void studentClasses.refetch();
      void heatmap.refetch();
    },
    concepts: (heatmap.data?.nodes ?? []).map((node) => ({
      id: node.id,
      label: node.label,
      percent: node.mastery.masteryPercent,
      evidenceCount: node.mastery.evidenceCount,
      isForgetting: node.mastery.isForgetting,
      hasQuestions: node.hasQuestions,
      hasPracticeQuestions: node.hasPracticeQuestions,
    })),
    links: heatmap.data?.edges ?? [],
    onPractice:
      isStudent && scope
        ? (conceptCode) =>
            practice.mutate({ classId: scope.classId, courseId: scope.courseId, mode: 'CONCEPT', conceptIds: [conceptCode] })
        : undefined,
    isStartingPractice: practice.isPending,
    learningPath: scope && studentClasses.isSuccess
      ? {
          targetCode,
          data: shown.data,
          isLoading: (shown.isFetching || followed.isLoading) && !shown.data,
          errorCode: isFollowedShown && followed.data && !followed.data.path
            ? 'LEARNING_PATH_TARGET_UNKNOWN'
            : shown.error instanceof ApiError ? shown.error.errorCode : undefined,
          show: (code) => setWanted({ scopeKey, code }),
          close: () => setWanted({ scopeKey, code: '' }),
          retry: () => void shown.refetch(),
          followedCode,
          follow: (standard) => {
            if (targetCode) followActions.follow.mutate({ target: targetCode, standard });
          },
          stop: () => followActions.stop.mutate(),
          isSaving: followActions.follow.isPending || followActions.stop.isPending,
        }
      : undefined,
    // The server decides who may write; students are simply not offered it.
    prerequisiteActions:
      isStudent || !scope
        ? undefined
        : {
            add: (prerequisiteCode, conceptCode) => prerequisites.add.mutate({ prerequisiteCode, conceptCode }),
            remove: (linkId) => prerequisites.remove.mutate(linkId),
            isSaving: prerequisites.add.isPending || prerequisites.remove.isPending,
          },
  };
}
