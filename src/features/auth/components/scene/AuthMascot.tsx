'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { EffectsBoundary } from './AuthEffects';
import { useOwl } from './OwlContext';

const OwlScene = dynamic(() => import('./OwlScene').then((module) => module.OwlScene), { ssr: false });

// All on one canvas, so they line up: a body and two wings that turn about the shoulders (together the open
// pose), and the picture with the eyes covered that takes over once the wings are up.
const BODY = '/images/auth/owl-body.png';
const WING_LEFT = '/images/auth/owl-wing-left.png';
const WING_RIGHT = '/images/auth/owl-wing-right.png';
const COVER = '/images/auth/owl-cover.png';
const LAYERS = [
  { src: BODY, className: 'ilms-owl-rig' },
  { src: WING_LEFT, className: 'ilms-owl-rig ilms-owl-wing-left' },
  { src: WING_RIGHT, className: 'ilms-owl-rig ilms-owl-wing-right' },
  { src: COVER, className: 'ilms-owl-cover' },
];
const RATIO = 620 / 760;
const TIPS = 3;

// Four arcs of the halo, one lit for each password level met.
function StrengthHalo({ strength }: { strength: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className="ilms-owl-halo">
      {[0, 1, 2, 3].map((level) => (
        <circle
          key={level}
          cx="50"
          cy="50"
          r="47"
          fill="none"
          pathLength="100"
          strokeDasharray="22 78"
          strokeDashoffset={-25 * level - 1.5}
          strokeWidth={level < strength ? 2.2 : 0.8}
          className={level < strength ? (strength === 4 ? 'is-full' : 'is-lit') : 'is-off'}
        />
      ))}
    </svg>
  );
}

/**
 * The owl beside the form. It is a few pictures and some CSS, so it runs on any device: it leans after the
 * pointer, raises its wings over its eyes for a password and reacts to how the form went.
 *
 * The owl built in code is shown where the device can draw it, and the pictures where it cannot. While that
 * is not yet known (`null`) the space stays empty, so one owl does not flash into the other.
 */
export function AuthMascot({ size, canDraw }: { size: number; canDraw: boolean | null }) {
  const t = useTranslations('auth.shell');
  const { mood, strength, react } = useOwl();
  const [tip, setTip] = useState<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const isDrawn = canDraw === true && !hasFailed;
  const isPicture = canDraw === false || hasFailed;

  // Written straight to the element: moving the pointer must not re-render anything.
  useEffect(() => {
    const follow = (event: PointerEvent) => {
      stage.current?.style.setProperty('--owl-x', ((event.clientX / window.innerWidth) * 2 - 1).toFixed(3));
      stage.current?.style.setProperty('--owl-y', ((event.clientY / window.innerHeight) * 2 - 1).toFixed(3));
    };
    window.addEventListener('pointermove', follow, { passive: true });
    return () => window.removeEventListener('pointermove', follow);
  }, []);

  return (
    <div className="relative mx-auto" style={{ width: size, height: size * RATIO }}>
      {tip !== null && (
        <p role="status" className="ilms-owl-tip absolute bottom-full left-1/2 z-20 w-60 -translate-x-1/2 rounded-2xl px-3 py-2 text-center text-xs font-semibold">
          {t(`tips.${tip}`)}
        </p>
      )}
      {strength !== null && isPicture && <StrengthHalo strength={strength} />}
      <button
        type="button"
        aria-label={t('owlLabel')}
        onClick={() => {
          react('hop');
          setTip((current) => (current === null ? 0 : (current + 1) % TIPS));
        }}
        onBlur={() => setTip(null)}
        className="relative block h-full w-full cursor-pointer"
      >
        {isDrawn ? (
          <EffectsBoundary onError={() => setHasFailed(true)}>
            <OwlScene mood={mood} strength={strength} isLite={size < 220} onLost={() => setHasFailed(true)} />
          </EffectsBoundary>
        ) : isPicture && (
        <div className="ilms-owl-float h-full w-full">
          <div ref={stage} data-mood={mood} className="ilms-owl-stage h-full w-full">
            {/* All stay loaded, so nothing is fetched in the middle of the movement. */}
            {LAYERS.map((layer) => (
              <Image key={layer.src} src={layer.src} alt="" fill sizes={`${size}px`} priority className={`ilms-owl-picture ${layer.className}`} />
            ))}
          </div>
        </div>
        )}
        {mood === 'cheer' && isPicture && (
          <span aria-hidden="true" className="ilms-owl-sparks">
            {Array.from({ length: 8 }, (_, index) => (
              <span key={index} style={{ '--angle': `${index * 45}deg` } as React.CSSProperties}>✦</span>
            ))}
          </span>
        )}
      </button>
    </div>
  );
}
