'use client';

import type { AppliedMastery, MasteryOverlay } from '../../model/mastery-overlay';
import { ConceptProgressPanel } from './ConceptProgressPanel';

interface MasteryDetailProps {
  overlay: MasteryOverlay;
  applied: AppliedMastery | null;
  selectedNodeId: string | null;
  onSelectNode: (id: string) => void;
}

/** Progress of the selected node; nothing when it is not a concept the course measures. */
export function MasteryDetail({ overlay, applied, selectedNodeId, onSelectNode }: MasteryDetailProps) {
  const code = selectedNodeId ? applied?.codeByNodeId.get(selectedNodeId) : undefined;
  const byCode = new Map(overlay.concepts.map((concept) => [concept.id, concept]));
  const concept = code ? byCode.get(code) : undefined;
  const progress = code ? applied?.result.progress.get(code) : undefined;
  if (!applied || !concept || !progress) return null;

  const selectCode = (next: string) => {
    const nodeId = applied.nodeIdByCode.get(next);
    if (nodeId) onSelectNode(nodeId);
  };
  const incoming = overlay.links.filter((link) => link.isPrerequisite && link.target === concept.id);
  const actions = overlay.prerequisiteActions;

  return (
    <ConceptProgressPanel
      concept={concept}
      progress={progress}
      blockers={progress.blockerIds.flatMap((id) => byCode.get(id) ?? [])}
      onPractice={overlay.onPractice}
      isStartingPractice={overlay.isStartingPractice}
      onShowPath={overlay.learningPath?.show}
      onSelect={selectCode}
      editor={
        actions && {
          current: incoming.flatMap((link) => {
            const source = byCode.get(link.source);
            return source ? [{ id: source.id, label: source.label, linkId: link.prerequisiteId ?? null }] : [];
          }),
          options: overlay.concepts.filter((c) => c.id !== concept.id && !incoming.some((link) => link.source === c.id)),
          isSaving: actions.isSaving,
          onAdd: (prerequisiteCode) => actions.add(prerequisiteCode, concept.id),
          onRemove: actions.remove,
        }
      }
    />
  );
}
