import type { DrawnEdge, RelationGroup, Vec3 } from '../../model/graph3d-model';
import type { PathMark } from '../../model/learning-path';
import type { ConceptProgress } from '../../model/unlock-rules';

export type NodeShape = 'concept' | 'process' | 'exercise' | 'topic' | 'detail';

export interface SceneNodeData {
  id: string;
  label: string;
  shape: NodeShape;
  degree: number;
  position: Vec3;
  /** Present only in the mastery view. */
  progress?: ConceptProgress & { percent: number; path?: PathMark };
}

export interface ScenePalette {
  background: string;
  star: string;
  focus: string;
  path: string;
  locked: string;
  learning: string;
  passed: string;
  nodes: Record<NodeShape, string>;
  edges: Record<RelationGroup, string>;
  isDark: boolean;
}

export interface SceneData {
  nodes: SceneNodeData[];
  edges: DrawnEdge[];
  /** Nodes that stay fully visible; null when nothing narrows the view. */
  litIds: ReadonlySet<string> | null;
  /** Nodes whose name is written next to them. */
  labelIds: ReadonlySet<string>;
  pathIds: string[];
  /** Links of a branching way; without it the path is the chain of `pathIds`. */
  pathPairs?: ReadonlySet<string> | null;
}
