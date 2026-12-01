'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { useTheme } from 'next-themes';
import type { RenderTier } from '@/components/shared/scene/render-tier';

// Loaded only when a tier asks for it, so a weak device never downloads the 3D library.
const KnowledgeConstellation = dynamic(
  () => import('./KnowledgeConstellation').then((module) => module.KnowledgeConstellation),
  { ssr: false },
);

// The page works without its decoration, so a failure to load or draw only removes it.
export class EffectsBoundary extends React.Component<
  { onError: () => void; fallback?: React.ReactNode; children: React.ReactNode },
  { hasFailed: boolean }
> {
  state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.hasFailed ? (this.props.fallback ?? null) : this.props.children;
  }
}

export function AuthEffects({
  tier,
  isCelebrating = false,
  onSlow,
  onFail,
}: {
  tier: RenderTier;
  isCelebrating?: boolean;
  onSlow: () => void;
  onFail: () => void;
}) {
  const { resolvedTheme } = useTheme();
  if (tier === 'static') return null;

  return (
    <EffectsBoundary onError={onFail}>
      {/* A new canvas per tier, because antialiasing is fixed when one is created. */}
      <KnowledgeConstellation
        key={tier}
        isLite={tier === 'lite'}
        isDark={resolvedTheme === 'dark'}
        isCelebrating={isCelebrating}
        onSlow={onSlow}
        onLost={onFail}
      />
    </EffectsBoundary>
  );
}
