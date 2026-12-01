'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { buildConstellation } from './constellation-data';
import { useSlowFrames } from './useSlowFrames';

export interface KnowledgeConstellationProps {
  isLite: boolean;
  isDark: boolean;
  isCelebrating?: boolean;
  /** Called when drawing stays below about 30 frames a second. */
  onSlow: () => void;
  /** Called when the browser takes the drawing context away. */
  onLost: () => void;
}

const SLOW_FPS = 30;

// A soft round dot; points are squares without one.
function dotTexture(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  const glow = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.35, 'rgba(255,255,255,0.85)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function Graph({ isLite, isDark, isCelebrating = false, onSlow }: Omit<KnowledgeConstellationProps, 'onLost'>) {
  const group = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const spinOffset = useRef(0);
  const data = useMemo(() => buildConstellation(isLite ? 34 : 72), [isLite]);
  const dot = useMemo(dotTexture, []);
  useEffect(() => () => dot.dispose(), [dot]);

  // The canvas lets clicks through, so the pointer is followed on the window.
  useEffect(() => {
    const follow = (event: PointerEvent) => {
      pointer.current.x = event.clientX / window.innerWidth - 0.5;
      pointer.current.y = event.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener('pointermove', follow, { passive: true });
    return () => window.removeEventListener('pointermove', follow);
  }, []);

  useSlowFrames(SLOW_FPS, onSlow);

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.05);
    const targetZ = isCelebrating ? 6.2 : 9;
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, step * 2.2);

    if (group.current) {
      if (isCelebrating) {
        spinOffset.current += step * 0.45;
      } else {
        spinOffset.current = THREE.MathUtils.lerp(spinOffset.current, 0, step * 2);
      }

      const swing = Math.sin(state.clock.elapsedTime * 0.07) * 0.28;
      group.current.rotation.y = THREE.MathUtils.lerp(
        group.current.rotation.y,
        swing + pointer.current.x * 0.3 + spinOffset.current,
        step * 2,
      );
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, pointer.current.y * 0.18, step * 2);

      const targetScale = isCelebrating ? 1.1 : 1;
      const nextScale = THREE.MathUtils.lerp(group.current.scale.x, targetScale, step * 2.4);
      group.current.scale.setScalar(nextScale);
    }
  });

  const nodeColor = isDark ? '#BAE6FD' : '#2563EB';
  const hubColor = isDark ? '#FDE68A' : '#4F46E5';

  return (
    <group ref={group}>
      <lineSegments>
        <bufferGeometry key={data.links.length}>
          <bufferAttribute attach="attributes-position" args={[data.links, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={isDark ? '#7DD3FC' : '#3B82F6'} transparent opacity={isDark ? 0.22 : 0.2} depthWrite={false} />
      </lineSegments>
      {[
        { positions: data.nodes, color: nodeColor, size: 0.16 },
        { positions: data.hubs, color: hubColor, size: 0.34 },
      ].map(({ positions, color, size }) => (
        <points key={`${size}-${positions.length}`}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          </bufferGeometry>
          <pointsMaterial map={dot} color={color} size={size} transparent opacity={isDark ? 0.95 : 0.7} depthWrite={false} sizeAttenuation />
        </points>
      ))}
    </group>
  );
}

/** Drifting nodes joined like a knowledge graph, behind the sign-in card. Decoration only. */
export function KnowledgeConstellation({ isLite, isDark, isCelebrating = false, onSlow, onLost }: KnowledgeConstellationProps) {
  return (
    <div aria-hidden="true" className="ilms-auth-constellation">
      <Canvas
        camera={{ position: [0, 0, 9], fov: 55 }}
        dpr={isLite ? 1 : [1, 1.5]}
        gl={{ antialias: !isLite, alpha: true, powerPreference: 'low-power' }}
        onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', onLost, { once: true })}
      >
        <Graph isLite={isLite} isDark={isDark} isCelebrating={isCelebrating} onSlow={onSlow} />
      </Canvas>
    </div>
  );
}
