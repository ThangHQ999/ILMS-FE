import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

const SAMPLE_SECONDS = 3;
// Loading makes the first frames slow on any machine.
const WARMUP_SECONDS = 2;
// A long gap is a hidden tab coming back. A very slow machine takes under this, and must be counted.
const HIDDEN_GAP_SECONDS = 2;

/** Calls `onSlow` when drawing stays below `minFps` for a few seconds. */
export function useSlowFrames(minFps: number, onSlow: () => void) {
  const sample = useRef({ time: 0, count: 0, warmup: 0 });

  useFrame((_, delta) => {
    const current = sample.current;
    if (document.hidden || delta > HIDDEN_GAP_SECONDS) return;
    if (current.warmup < WARMUP_SECONDS) {
      current.warmup += delta;
      return;
    }
    current.time += delta;
    current.count += 1;
    if (current.time >= SAMPLE_SECONDS) {
      if (current.count / current.time < minFps) onSlow();
      current.time = 0;
      current.count = 0;
    }
  });
}
