'use client';

import { useCallback, useState } from 'react';

export type GraphViewMode = 'scene' | 'flat' | 'table';

const STORAGE_KEY = 'ilms_graph_view';

function hasWebGl2(): boolean {
  return Boolean(document.createElement('canvas').getContext('webgl2'));
}

/** 3D is the default only where it is comfortable; a choice made by the user always wins. */
function initialMode(): GraphViewMode {
  const canRender = hasWebGl2();
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'flat' || (stored === 'scene' && canRender)) return stored;
  } catch {
    // Storage can be blocked; fall through to the default.
  }
  const isComfortable =
    window.matchMedia('(min-width: 768px)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return canRender && isComfortable ? 'scene' : 'flat';
}

/** Client only: the knowledge graph page is rendered with `ssr: false`. */
export function useGraphViewMode() {
  const [mode, setMode] = useState<GraphViewMode>(initialMode);
  const [isSceneAvailable, setIsSceneAvailable] = useState(hasWebGl2);

  const selectMode = useCallback((next: GraphViewMode) => {
    setMode(next);
    if (next === 'table') return;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The choice then lasts for this visit only.
    }
  }, []);

  const disableScene = useCallback(() => {
    setIsSceneAvailable(false);
    setMode('flat');
  }, []);

  return { mode, selectMode, isSceneAvailable, disableScene };
}
