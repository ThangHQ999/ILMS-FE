'use client';

import { useCallback, useEffect, useState } from 'react';
import { canDrawMascot, chooseTier, lowerTier, readDeviceSignals, type DeviceSignals, type EffectsPreference, type RenderTier } from './render-tier';

const STORAGE_KEY = 'ilms_3d_effects';

function storedPreference(): EffectsPreference {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'on' || value === 'off' ? value : 'auto';
  } catch {
    return 'auto';
  }
}

/** Starts at `static`, so nothing 3D is loaded before the device has been looked at. */
export function useRenderTier() {
  const [signals, setSignals] = useState<DeviceSignals | null>(null);
  const [preference, setPreference] = useState<EffectsPreference>('auto');
  // Lowered while running, for this visit only.
  const [limit, setLimit] = useState<RenderTier | null>(null);

  useEffect(() => {
    setPreference(storedPreference());
    setSignals(readDeviceSignals());
  }, []);

  const chosen: RenderTier = signals ? chooseTier(signals, preference) : 'static';
  const rank = { static: 0, lite: 1, full: 2 };
  const tier = limit && rank[limit] < rank[chosen] ? limit : chosen;

  const setEnabled = useCallback((isEnabled: boolean) => {
    const next: EffectsPreference = isEnabled ? 'on' : 'off';
    setPreference(next);
    setLimit(null);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The choice then lasts for this visit only.
    }
  }, []);

  /** The drawing is too slow: one step down. */
  const degrade = useCallback(() => setLimit((current) => lowerTier(current ?? (chosen === 'static' ? 'lite' : chosen))), [chosen]);
  /** Drawing failed altogether. */
  const giveUp = useCallback(() => setLimit('static'), []);

  return {
    tier,
    isSupported: signals !== null && signals.webgl !== 'none',
    /** `null` until the device has been looked at. */
    hasMascot: signals ? canDrawMascot(signals, preference) : null,
    setEnabled,
    degrade,
    giveUp,
  };
}
