'use client';

import { useEffect, useState } from 'react';
import type { ScenePalette } from './scene-types';

function readPalette(): ScenePalette {
  const root = document.documentElement;
  const styles = getComputedStyle(root);
  const token = (name: string) => styles.getPropertyValue(`--graph-${name}`).trim();
  return {
    isDark: root.classList.contains('dark'),
    background: token('bg'),
    star: token('star'),
    focus: token('focus'),
    path: token('path'),
    locked: token('locked'),
    learning: token('learning'),
    passed: token('passed'),
    nodes: {
      concept: token('node-concept'),
      process: token('node-process'),
      exercise: token('node-exercise'),
      topic: token('node-topic'),
      detail: token('node-detail'),
    },
    edges: {
      prerequisite: token('edge-prerequisite'),
      structure: token('edge-structure'),
      related: token('edge-related'),
      causal: token('edge-causal'),
    },
  };
}

/** WebGL cannot use CSS variables, so the graph colours are read again whenever the theme changes. */
export function useScenePalette(): ScenePalette | null {
  const [palette, setPalette] = useState<ScenePalette | null>(null);

  useEffect(() => {
    setPalette(readPalette());
    const observer = new MutationObserver(() => setPalette(readPalette()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return palette;
}
