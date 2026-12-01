'use client';

import { type ComponentRef, useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera, Vector3 } from 'three';
import type { Vec3 } from '../../model/graph3d-model';

export interface CameraCommand {
  type: 'in' | 'out' | 'reset';
  /** Changes on every press, so the same command can be repeated. */
  nonce: number;
}

interface CameraRigProps {
  radius: number;
  focus: Vec3 | null;
  /** The selected node; the camera moves when this changes, not when the layout moves the node. */
  focusId: string | null;
  command: CameraCommand | null;
  isAutoRotating: boolean;
  isAnimated: boolean;
  onInteract: () => void;
}

export function CameraRig({ radius, focus, focusId, command, isAutoRotating, isAnimated, onInteract }: CameraRigProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const camera = useThree((state) => state.camera);
  const aspect = useThree((state) => state.size.width / Math.max(state.size.height, 1));
  const goal = useRef<{ target: Vector3; distance: number } | null>(null);

  const fitDistance = () => {
    const fov = camera instanceof PerspectiveCamera ? camera.fov : 50;
    const half = (fov * Math.PI) / 360;
    const horizontal = Math.atan(Math.tan(half) * aspect);
    return (radius + 3) / Math.sin(Math.min(half, horizontal));
  };

  const currentDistance = () => camera.position.distanceTo(controls.current?.target ?? new Vector3());

  // The effects below react to one value each on purpose: re-running on every render would fight the user.
  // Frame the whole graph on first show and whenever its size changes.
  useEffect(() => {
    goal.current = null;
    const distance = fitDistance();
    controls.current?.target.set(0, 0, 0);
    camera.position.set(distance * 0.15, distance * 0.25, distance * 0.95);
    controls.current?.update();
  }, [radius]);

  // The selection made while loading must not zoom the first view in: only a later change flies.
  const focusKey = focus ? focusId ?? '' : '';
  const previousFocus = useRef(focusKey);
  useEffect(() => {
    if (!focusKey || focusKey === previousFocus.current) return;
    const isInitialSelection = previousFocus.current === '';
    previousFocus.current = focusKey;
    if (!isInitialSelection && focus) goal.current = { target: new Vector3(...focus), distance: Math.min(currentDistance(), fitDistance() * 0.8) };
  }, [focusKey]);

  useEffect(() => {
    if (!command) return;
    if (command.type === 'reset') {
      goal.current = { target: new Vector3(), distance: fitDistance() };
      return;
    }
    const factor = command.type === 'in' ? 0.75 : 1.33;
    goal.current = {
      target: controls.current?.target.clone() ?? new Vector3(),
      distance: currentDistance() * factor,
    };
  }, [command]);

  useFrame((_, delta) => {
    const orbit = controls.current;
    const next = goal.current;
    if (!orbit || !next) return;
    const ease = isAnimated ? 1 - Math.exp(-delta * 6) : 1;
    const offset = camera.position.clone().sub(orbit.target);
    const length = offset.length() + (next.distance - offset.length()) * ease;
    orbit.target.lerp(next.target, ease);
    camera.position.copy(orbit.target).add(offset.setLength(length));
    orbit.update();
    if (orbit.target.distanceTo(next.target) < 0.05 && Math.abs(length - next.distance) < 0.05) goal.current = null;
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping={isAnimated}
      autoRotate={isAutoRotating}
      autoRotateSpeed={0.6}
      minDistance={6}
      maxDistance={Math.max(fitDistance() * 2.5, 40)}
      onStart={() => {
        goal.current = null;
        onInteract();
      }}
    />
  );
}
