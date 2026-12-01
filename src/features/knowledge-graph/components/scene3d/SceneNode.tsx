'use client';

import type { ThreeEvent } from '@react-three/fiber';
import { StateRing } from './StateRing';
import type { SceneNodeData, ScenePalette } from './scene-types';

export function nodeRadius(node: SceneNodeData): number {
  if (node.shape === 'detail') return 0.45;
  return Math.min(1.7, 0.85 + node.degree * 0.12) * (node.shape === 'topic' ? 1.2 : 1);
}

interface SceneNodeProps {
  node: SceneNodeData;
  palette: ScenePalette;
  isDimmed: boolean;
  isSelected: boolean;
  isActive: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

export function SceneNode({
  node, palette, isDimmed, isSelected, isActive, onSelect, onHover,
}: SceneNodeProps) {
  const radius = nodeRadius(node);
  const isLocked = node.progress?.state === 'locked';
  const color = isLocked ? palette.locked : palette.nodes[node.shape];
  const opacity = isDimmed ? 0.16 : isLocked ? 0.5 : 1;

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(node.id);
  };
  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHover(node.id);
  };
  const handleOut = () => {
    document.body.style.cursor = '';
    onHover(null);
  };

  return (
    <group position={node.position} scale={isActive ? 1.18 : 1}>
      <mesh onClick={handleClick} onPointerOver={handleOver} onPointerOut={handleOut}>
        {node.shape === 'process' ? (
          <cylinderGeometry args={[radius, radius, radius * 1.1, 6]} />
        ) : node.shape === 'exercise' ? (
          <octahedronGeometry args={[radius * 1.15]} />
        ) : (
          <sphereGeometry args={[radius, 32, 24]} />
        )}
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isLocked ? 0.05 : palette.isDark ? 0.45 : 0.12}
          roughness={0.45}
          metalness={0.1}
          transparent
          opacity={opacity}
          flatShading={node.shape === 'process' || node.shape === 'exercise'}
        />
      </mesh>

      {/* A faint shell instead of a bloom pass: a glow that never washes the cluster out. */}
      {palette.isDark && !isDimmed && !isLocked && (
        <mesh raycast={() => null}>
          <sphereGeometry args={[radius * 1.55, 24, 16]} />
          <meshBasicMaterial color={color} transparent opacity={0.1} depthWrite={false} />
        </mesh>
      )}

      {node.shape === 'topic' && (
        <mesh rotation={[Math.PI / 2.4, 0, 0]} raycast={() => null}>
          <torusGeometry args={[radius * 1.6, radius * 0.07, 12, 48]} />
          <meshBasicMaterial color={color} transparent opacity={opacity * 0.8} />
        </mesh>
      )}

      {node.progress && !isDimmed && <StateRing progress={node.progress} radius={radius} palette={palette} />}

      {isSelected && (
        <mesh rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
          <torusGeometry args={[radius * 1.85, radius * 0.08, 12, 64]} />
          <meshBasicMaterial color={palette.focus} />
        </mesh>
      )}
    </group>
  );
}
