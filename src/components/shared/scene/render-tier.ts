/** How much 3D a device gets: all of it, a lighter version, or none (the library is then not loaded). */
export type RenderTier = 'full' | 'lite' | 'static';

/** What the visitor chose; `auto` leaves it to the device. */
export type EffectsPreference = 'auto' | 'on' | 'off';

export interface DeviceSignals {
  webgl: 'ok' | 'software' | 'none';
  hasReducedMotion: boolean;
  isSavingData: boolean;
  /** Not every browser tells; Chrome reports at most 8. */
  memoryGb?: number;
  cores?: number;
  width: number;
}

export function chooseTier(signals: DeviceSignals, preference: EffectsPreference): RenderTier {
  if (preference === 'off' || signals.webgl === 'none') return 'static';
  const isNarrow = signals.width < 768;
  // An explicit "on" outranks every guess about the machine.
  if (preference === 'on') return isNarrow ? 'lite' : 'full';

  const isWeak =
    signals.webgl === 'software' ||
    signals.hasReducedMotion ||
    signals.isSavingData ||
    (signals.memoryGb !== undefined && signals.memoryGb <= 4) ||
    (signals.cores !== undefined && signals.cores <= 4);
  if (isWeak) return 'static';
  return isNarrow || (signals.cores !== undefined && signals.cores <= 6) ? 'lite' : 'full';
}

/**
 * Whether the small 3D mascot is drawn. It is far lighter than a full-screen scene, so a system asking for
 * reduced motion does not rule it out; a weak machine, data saving or the visitor's "off" do.
 */
export function canDrawMascot(signals: DeviceSignals, preference: EffectsPreference): boolean {
  if (preference === 'off' || signals.webgl === 'none') return false;
  if (preference === 'on') return true;
  return (
    signals.webgl === 'ok' &&
    !signals.isSavingData &&
    (signals.memoryGb === undefined || signals.memoryGb > 4) &&
    (signals.cores === undefined || signals.cores > 4)
  );
}

export function lowerTier(tier: RenderTier): RenderTier {
  return tier === 'full' ? 'lite' : 'static';
}

function detectWebgl(): DeviceSignals['webgl'] {
  const probe = (options?: WebGLContextAttributes) => {
    const context = document.createElement('canvas').getContext('webgl2', options);
    // Browsers allow only a few live contexts, so the probe gives its own back.
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return context !== null;
  };
  try {
    if (probe({ failIfMajorPerformanceCaveat: true })) return 'ok';
    return probe() ? 'software' : 'none';
  } catch {
    return 'none';
  }
}

export function readDeviceSignals(): DeviceSignals {
  const hints = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return {
    webgl: detectWebgl(),
    hasReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    isSavingData: Boolean(hints.connection?.saveData),
    memoryGb: hints.deviceMemory,
    cores: navigator.hardwareConcurrency || undefined,
    width: window.innerWidth,
  };
}
