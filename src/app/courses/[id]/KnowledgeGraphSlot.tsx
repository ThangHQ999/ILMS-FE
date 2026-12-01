'use client';

import { KnowledgeGraphPageView } from '@/features/knowledge-graph';
import { useMasteryOverlay } from '../../knowledge-graph/useMasteryOverlay';

/** The knowledge graph of one course inside its page: the same view as the graph page. */
export function KnowledgeGraphSlot({ courseId, materialId }: { courseId: string; materialId: string | null }) {
  return (
    <KnowledgeGraphPageView
      useMastery={useMasteryOverlay}
      embeddedCourseId={courseId}
      embeddedMaterialId={materialId}
    />
  );
}
