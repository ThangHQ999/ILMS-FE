'use client';

import React, { useEffect, useRef } from 'react';

export interface StarlightBurstCanvasProps {
  isActive: boolean;
  isDark: boolean;
}

type ParticleKind = 'ribbon' | 'diamond' | 'dot' | 'firefly';

interface BurstParticle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  spin: number;
  spinPhase: number;
  swayPhase: number;
  delayMs: number;
  lifeMs: number;
  maxLifeMs: number;
}

const LIGHT_PALETTE = ['#2563EB', '#0EA5E9', '#10B981', '#F59E0B', '#6366F1', '#38BDF8'] as const;
const DARK_PALETTE = ['#7DD3FC', '#38BDF8', '#34D399', '#FBBF24', '#A5B4FC', '#E0F2FE'] as const;

function createParticles(width: number, height: number, isDark: boolean): BurstParticle[] {
  const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
  const cx = width * 0.5;
  const cy = height * 0.44;
  const particles: BurstParticle[] = [];

  // Wave 1: 28 radial/upward arc particles (ribbons, 4-point diamonds, luminous dots)
  const waveOneKinds: readonly ParticleKind[] = ['ribbon', 'diamond', 'dot'];
  for (let i = 0; i < 28; i++) {
    const baseAngle = -Math.PI + (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
    const speed = 2.8 + Math.random() * 4.4;
    particles.push({
      kind: waveOneKinds[i % waveOneKinds.length],
      x: cx + (Math.random() - 0.5) * 18,
      y: cy + (Math.random() - 0.5) * 18,
      vx: Math.cos(baseAngle) * speed,
      vy: Math.sin(baseAngle) * speed - 1.25,
      size: 4 + Math.random() * 4.5,
      color: palette[i % palette.length],
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.22,
      spinPhase: Math.random() * Math.PI * 2,
      swayPhase: 0,
      delayMs: 0,
      lifeMs: 0,
      maxLifeMs: 780 + Math.random() * 340,
    });
  }

  // Wave 2: 8 floating firefly motes with gentle horizontal sway
  for (let i = 0; i < 8; i++) {
    const offsetAngle = (i / 8) * Math.PI * 2;
    particles.push({
      kind: 'firefly',
      x: cx + Math.cos(offsetAngle) * (36 + Math.random() * 48),
      y: cy + Math.sin(offsetAngle) * 24,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -(0.7 + Math.random() * 0.8),
      size: 2.2 + Math.random() * 1.8,
      color: palette[(i + 2) % palette.length],
      rotation: 0,
      spin: 0,
      spinPhase: Math.random() * Math.PI * 2,
      swayPhase: Math.random() * Math.PI * 2,
      delayMs: 180,
      lifeMs: 0,
      maxLifeMs: 850 + Math.random() * 260,
    });
  }

  return particles;
}

function drawDiamond(ctx: CanvasRenderingContext2D, radius: number): void {
  const inner = radius * 0.34;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.lineTo(inner, -inner);
  ctx.lineTo(radius, 0);
  ctx.lineTo(inner, inner);
  ctx.lineTo(0, radius);
  ctx.lineTo(-inner, inner);
  ctx.lineTo(-radius, 0);
  ctx.lineTo(-inner, -inner);
  ctx.closePath();
  ctx.fill();
}

export function StarlightBurstCanvas({ isActive, isDark }: StarlightBurstCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isActive || typeof window === 'undefined') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    if (width <= 0 || height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const particles = createParticles(width, height, isDark);
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(32, Math.max(1, now - lastTime));
      lastTime = now;
      const frameScale = dt / 16.667;

      ctx.clearRect(0, 0, width, height);

      let hasAlive = false;
      for (const p of particles) {
        if (p.delayMs > 0) {
          p.delayMs -= dt;
          hasAlive = true;
          continue;
        }
        if (p.lifeMs >= p.maxLifeMs) continue;

        hasAlive = true;
        p.lifeMs += dt;
        const progress = Math.min(1, p.lifeMs / p.maxLifeMs);
        const alpha = progress < 0.15 ? progress / 0.15 : Math.max(0, 1 - (progress - 0.15) / 0.85);

        if (p.kind === 'firefly') {
          p.swayPhase += 0.08 * frameScale;
          p.x += (p.vx + Math.sin(p.swayPhase) * 0.45) * frameScale;
          p.y += p.vy * frameScale;
        } else {
          const drag = Math.pow(0.965, frameScale);
          p.vx *= drag;
          p.vy = p.vy * drag + 0.085 * frameScale;
          p.x += p.vx * frameScale;
          p.y += p.vy * frameScale;
          p.rotation += p.spin * frameScale;
          p.spinPhase += 0.18 * frameScale;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.globalAlpha = alpha * 0.92;
        ctx.fillStyle = p.color;

        if (p.kind === 'ribbon') {
          ctx.rotate(p.rotation);
          const tumble = Math.max(0.22, Math.abs(Math.cos(p.spinPhase)));
          ctx.scale(1, tumble);
          const w = p.size * 1.9;
          const h = p.size * 0.62;
          ctx.beginPath();
          ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
          ctx.fill();
        } else if (p.kind === 'diamond') {
          ctx.rotate(p.rotation * 0.5);
          drawDiamond(ctx, p.size * 0.95);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (hasAlive) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isActive, isDark]);

  if (!isActive) return null;

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0" />;
}
