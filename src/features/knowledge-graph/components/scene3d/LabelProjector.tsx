'use client';

import type { RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { nodeRadius } from './SceneNode';
import type { SceneNodeData } from './scene-types';

interface LabelProjectorProps {
  /** Ordered by priority: a label that would cover an earlier one is hidden. */
  nodes: SceneNodeData[];
  elements: RefObject<Map<string, HTMLElement>>;
}

const point = new Vector3();

/**
 * Keeps plain DOM labels under their nodes. The labels live outside the canvas, so they stay sharp,
 * follow the theme and need no second React root.
 */
export function LabelProjector({ nodes, elements }: LabelProjectorProps) {
  useFrame(({ camera, size }) => {
    const taken: { x: number; y: number; width: number }[] = [];
    for (const node of nodes) {
      const element = elements.current.get(node.id);
      if (!element) continue;

      point.set(node.position[0], node.position[1] - nodeRadius(node) - 0.35, node.position[2]).project(camera);
      const x = ((point.x + 1) / 2) * size.width;
      const y = ((1 - point.y) / 2) * size.height;
      const width = element.offsetWidth;
      const isCovered = taken.some((box) => Math.abs(box.y - y) < 24 && Math.abs(box.x - x) < (box.width + width) / 2);

      if (point.z > 1 || isCovered) {
        element.style.visibility = 'hidden';
        continue;
      }
      taken.push({ x, y, width });
      element.style.visibility = 'visible';
      element.style.transform = `translate(-50%, 0) translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  });
  return null;
}
