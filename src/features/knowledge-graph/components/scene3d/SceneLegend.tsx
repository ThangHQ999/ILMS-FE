'use client';

import { useTranslations } from 'next-intl';
import type { SceneData, ScenePalette } from './scene-types';

/** Explains only the shapes and relation kinds that are on screen. */
export function SceneLegend({ palette, data }: { palette: ScenePalette | null; data: SceneData }) {
  const t = useTranslations('knowledgeGraph.view3d');
  if (!palette) return null;
  const shapes = [...new Set(data.nodes.map((node) => node.shape))];
  const groups = [...new Set(data.edges.map((edge) => edge.group))];

  return (
    <ul
      aria-label={t('legend')}
      className="pointer-events-none absolute bottom-16 left-3 z-10 hidden max-w-[220px] space-y-1 rounded-3xl bg-surface/85 px-4 py-3 text-[11px] text-foreground shadow-sm lg:block"
    >
      {shapes.map((shape) => (
        <li key={shape} className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={`h-2.5 w-2.5 shrink-0 ${shape === 'exercise' ? 'rotate-45' : shape === 'process' ? 'rounded-[3px]' : 'rounded-full'}`}
            style={{ backgroundColor: palette.nodes[shape] }}
          />
          {t(`shape.${shape}`)}
        </li>
      ))}
      {groups.map((group) => (
        <li key={group} className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="w-4 shrink-0 border-t-2"
            style={{ borderColor: palette.edges[group], borderStyle: group === 'related' ? 'dashed' : 'solid' }}
          />
          {t(`relation.${group}`)}
        </li>
      ))}
    </ul>
  );
}
