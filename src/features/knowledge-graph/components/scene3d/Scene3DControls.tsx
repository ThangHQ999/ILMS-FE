'use client';

import { useTranslations } from 'next-intl';
import type { Layout3D } from '../../model/graph3d-model';
import type { CameraCommand } from './CameraRig';

const LAYOUTS: Layout3D[] = ['constellation', 'layers', 'orbit'];

interface Scene3DControlsProps {
  layout: Layout3D;
  onLayoutChange: (layout: Layout3D) => void;
  isRotationOn: boolean;
  canRotate: boolean;
  onToggleRotation: () => void;
  onCommand: (type: CameraCommand['type']) => void;
  hasPath: boolean;
  onClearPath: () => void;
  isFullscreen: boolean;
}

function IconButton({ icon, label, onClick, isPressed, isDisabled }: {
  icon: string; label: string; onClick: () => void; isPressed?: boolean; isDisabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isDisabled}
      aria-label={label}
      aria-pressed={isPressed}
      title={label}
      className={`flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40 ${
        isPressed ? 'bg-primary-container text-primary-on-container' : 'text-foreground hover:bg-surface-hover'
      }`}
    >
      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{icon}</span>
    </button>
  );
}

export function Scene3DControls({
  layout, onLayoutChange, isRotationOn, canRotate, onToggleRotation, onCommand, hasPath, onClearPath, isFullscreen,
}: Scene3DControlsProps) {
  const t = useTranslations('knowledgeGraph.view3d');
  return (
    <div className={`pointer-events-none absolute bottom-3 left-3 z-20 flex flex-wrap items-center justify-end gap-2 ${isFullscreen ? 'right-24' : 'right-3'}`}>
      {hasPath && (
        <button
          type="button"
          onClick={onClearPath}
          className="pointer-events-auto whitespace-nowrap rounded-full bg-warning-container px-4 py-2 text-xs font-semibold text-warning-on-container"
        >
          {t('clearPath')}
        </button>
      )}
      <div role="group" aria-label={t('layoutLabel')} className="pointer-events-auto flex rounded-full bg-surface/95 p-1 shadow-md">
        {LAYOUTS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={layout === option}
            onClick={() => onLayoutChange(option)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
              layout === option ? 'bg-primary-container text-primary-on-container' : 'text-muted-foreground hover:bg-surface-hover'
            }`}
          >
            {t(`layout.${option}`)}
          </button>
        ))}
      </div>
      <div className="pointer-events-auto flex rounded-full bg-surface/95 p-1 shadow-md">
        <IconButton icon="add" label={t('zoomIn')} onClick={() => onCommand('in')} />
        <IconButton icon="remove" label={t('zoomOut')} onClick={() => onCommand('out')} />
        <IconButton icon="fit_screen" label={t('reset')} onClick={() => onCommand('reset')} />
        <IconButton
          icon="360"
          label={t('autoRotate')}
          isPressed={isRotationOn}
          isDisabled={!canRotate}
          onClick={onToggleRotation}
        />
      </div>
    </div>
  );
}
