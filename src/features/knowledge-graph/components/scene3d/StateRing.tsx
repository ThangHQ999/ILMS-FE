'use client';

import { Billboard } from '@react-three/drei';
import type { SceneNodeData, ScenePalette } from './scene-types';

const DASHES = 10;

interface StateRingProps {
  progress: NonNullable<SceneNodeData['progress']>;
  radius: number;
  palette: ScenePalette;
}

/** Faces the camera: a progress arc once there is a score, a dashed ring when ready to start. */
export function StateRing({ progress, radius, palette }: StateRingProps) {
  const ring = radius * 1.45;
  const tube = radius * 0.1;

  if (progress.state === 'locked' || progress.state === 'noQuestions') return null;

  if (progress.state === 'ready') {
    return (
      <Billboard>
        {Array.from({ length: DASHES }, (_, i) => (
          <mesh key={i} rotation={[0, 0, (i / DASHES) * Math.PI * 2]} raycast={() => null}>
            <torusGeometry args={[ring, tube * 0.7, 8, 8, Math.PI / DASHES]} />
            <meshBasicMaterial color={palette.focus} />
          </mesh>
        ))}
      </Billboard>
    );
  }

  const share = Math.min(Math.max(progress.percent, 2), 100) / 100;
  const color = progress.state === 'learning' ? palette.learning : palette.passed;
  return (
    <Billboard>
      <mesh raycast={() => null}>
        <torusGeometry args={[ring, tube * 0.45, 8, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.25} />
      </mesh>
      {/* Starts at twelve o'clock and fills clockwise. */}
      <mesh rotation={[0, 0, Math.PI / 2 - share * Math.PI * 2]} raycast={() => null}>
        <torusGeometry args={[ring, tube, 10, 64, share * Math.PI * 2]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </Billboard>
  );
}
