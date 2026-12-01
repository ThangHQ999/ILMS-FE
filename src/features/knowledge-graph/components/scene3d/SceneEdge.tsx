'use client';

import { useMemo, useRef } from 'react';
import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Color, type Mesh, QuadraticBezierCurve3, Quaternion, Vector3 } from 'three';
import { curveControl, type DrawnEdge, type Vec3 } from '../../model/graph3d-model';
import type { ScenePalette } from './scene-types';

const SEGMENTS = 32;
const UP = new Vector3(0, 1, 0);

interface SceneEdgeProps {
  edge: DrawnEdge;
  from: Vec3;
  to: Vec3;
  /** Radius of the target node, so the arrow head stops at its surface. */
  targetRadius: number;
  palette: ScenePalette;
  isDimmed: boolean;
  isActive: boolean;
  isOnPath: boolean;
  isAnimated: boolean;
  /** Leads into a locked concept. */
  isBlocked?: boolean;
}

export function SceneEdge({
  edge, from, to, targetRadius, palette, isDimmed, isActive, isOnPath, isAnimated, isBlocked = false,
}: SceneEdgeProps) {
  const particles = useRef<(Mesh | null)[]>([]);
  const color = isOnPath ? palette.path : palette.edges[edge.group];

  const curve = useMemo(
    () => new QuadraticBezierCurve3(
      new Vector3(...from),
      new Vector3(...curveControl(from, to, edge.lane)),
      new Vector3(...to),
    ),
    [from, to, edge.lane],
  );
  const points = useMemo(() => curve.getPoints(SEGMENTS), [curve]);

  // Fades in from the source, so direction can be read without any motion.
  const colors = useMemo(() => {
    const end = new Color(color);
    const start = end.clone().lerp(new Color(palette.background), edge.isDirected ? 0.35 : 0);
    return points.map((_, i) => start.clone().lerp(end, i / SEGMENTS));
  }, [color, palette.background, edge.isDirected, points]);

  const arrow = useMemo(() => {
    const length = curve.getLength() || 1;
    const t = Math.min(0.94, Math.max(0.5, 1 - (targetRadius + 0.55) / length));
    return {
      position: curve.getPointAt(t),
      quaternion: new Quaternion().setFromUnitVectors(UP, curve.getTangentAt(t).normalize()),
    };
  }, [curve, targetRadius]);

  const hasParticles = isAnimated && !isBlocked && !isDimmed && edge.isDirected && (isActive || isOnPath);

  useFrame(({ clock }) => {
    if (!hasParticles) return;
    particles.current.forEach((mesh, i) => {
      if (mesh) curve.getPointAt((clock.elapsedTime * 0.35 + i / 3) % 1, mesh.position);
    });
  });

  const opacity = isDimmed ? 0.08 : isActive || isOnPath ? 1 : 0.95;
  const width = isOnPath ? 4.5 : isActive ? 3.4 : 2.6;

  return (
    <group>
      <Line
        points={points}
        vertexColors={colors}
        lineWidth={width}
        dashed={edge.group === 'related' || isBlocked}
        dashSize={0.7}
        gapSize={0.45}
        transparent
        opacity={opacity}
        raycast={() => null}
      />
      {edge.isDirected && (
        <mesh position={arrow.position} quaternion={arrow.quaternion} raycast={() => null}>
          <coneGeometry args={[isActive || isOnPath ? 0.32 : 0.24, isActive || isOnPath ? 0.85 : 0.65, 12]} />
          <meshBasicMaterial color={color} transparent opacity={opacity} />
        </mesh>
      )}
      {hasParticles &&
        [0, 1, 2].map((i) => (
          <mesh key={i} ref={(mesh) => { particles.current[i] = mesh; }} raycast={() => null}>
            <sphereGeometry args={[0.16, 8, 8]} />
            <meshBasicMaterial color={color} />
          </mesh>
        ))}
    </group>
  );
}
