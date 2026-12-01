'use client';

import { type RefObject, useMemo } from 'react';
import { Stars } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { pairKey } from '../../model/learning-path';
import { boundingRadius } from '../../model/graph3d-model';
import { CameraRig, type CameraCommand } from './CameraRig';
import { LabelProjector } from './LabelProjector';
import { SceneEdge } from './SceneEdge';
import { nodeRadius, SceneNode } from './SceneNode';
import type { SceneData, SceneNodeData, ScenePalette } from './scene-types';

export interface GraphScene3DProps {
  data: SceneData;
  palette: ScenePalette;
  selectedId: string | null;
  hoveredId: string | null;
  command: CameraCommand | null;
  isAutoRotating: boolean;
  isAnimated: boolean;
  label: string;
  labelledNodes: SceneNodeData[];
  labelElements: RefObject<Map<string, HTMLElement>>;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
  onInteract: () => void;
  onContextLost: () => void;
}

export default function GraphScene3D({
  data, palette, selectedId, hoveredId, command, isAutoRotating, isAnimated, label, labelledNodes, labelElements,
  onSelect, onHover, onInteract, onContextLost,
}: GraphScene3DProps) {
  const byId = useMemo(() => new Map(data.nodes.map((node) => [node.id, node])), [data.nodes]);
  const radius = useMemo(
    () => boundingRadius(new Map(data.nodes.map((node) => [node.id, node.position]))),
    [data.nodes],
  );
  const pathSteps = useMemo(
    () => data.pathPairs ?? new Set(data.pathIds.slice(1).map((id, i) => pairKey(data.pathIds[i], id))),
    [data.pathIds, data.pathPairs],
  );
  const activeId = hoveredId ?? selectedId;

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 50, near: 0.1, far: 2000 }}
      onPointerMissed={() => onSelect(null)}
      onCreated={({ gl }) =>
        gl.domElement.addEventListener('webglcontextlost', () => {
          // R3F drops the context itself when the scene is removed; only a visible canvas has really failed.
          if (gl.domElement.isConnected) onContextLost();
        })
      }
      role="img"
      aria-label={label}
    >
      <color attach="background" args={[palette.background]} />
      <ambientLight intensity={palette.isDark ? 0.8 : 1.6} />
      <directionalLight position={[10, 18, 14]} intensity={palette.isDark ? 1.2 : 1.8} />
      {palette.isDark && <Stars radius={Math.max(radius * 5, 80)} depth={40} count={900} factor={3} saturation={0} fade />}

      {data.edges.map((edge) => {
        const from = byId.get(edge.from);
        const to = byId.get(edge.to);
        if (!from || !to) return null;
        // A learning path runs along prerequisites only.
        const isOnPath = pathSteps.has(pairKey(edge.from, edge.to)) && (!data.pathPairs || edge.group === 'prerequisite');
        const isLit = !data.litIds || (data.litIds.has(edge.from) && data.litIds.has(edge.to));
        return (
          <SceneEdge
            key={edge.id}
            edge={edge}
            from={from.position}
            to={to.position}
            targetRadius={nodeRadius(to)}
            palette={palette}
            isDimmed={!isLit && !isOnPath}
            isActive={edge.from === activeId || edge.to === activeId}
            isOnPath={isOnPath}
            isAnimated={isAnimated}
            isBlocked={to.progress?.state === 'locked' && edge.group === 'prerequisite'}
          />
        );
      })}

      {data.nodes.map((node) => (
        <SceneNode
          key={node.id}
          node={node}
          palette={palette}
          isDimmed={Boolean(data.litIds) && !data.litIds?.has(node.id) && !data.pathIds.includes(node.id)}
          isSelected={node.id === selectedId}
          isActive={node.id === activeId}
          onSelect={onSelect}
          onHover={onHover}
        />
      ))}

      <LabelProjector nodes={labelledNodes} elements={labelElements} />

      <CameraRig
        radius={radius}
        focus={selectedId ? byId.get(selectedId)?.position ?? null : null}
        focusId={selectedId}
        command={command}
        isAutoRotating={isAutoRotating}
        isAnimated={isAnimated}
        onInteract={onInteract}
      />
    </Canvas>
  );
}
