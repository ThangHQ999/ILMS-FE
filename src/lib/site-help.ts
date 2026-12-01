import { z } from 'zod';
import { api } from '@/lib/axios';
import type { ApiResponse } from '@/types/common';

export const siteHelpSchema = z.object({ intent: z.string(), answer: z.string() });

export type SiteHelp = z.infer<typeof siteHelpSchema>;

// The first match wins, so a lesson is not shown as its course.
const LINK_ICONS: [RegExp, string][] = [
  [/\/lessons\//, 'menu_book'],
  [/^\/knowledge-graph/, 'hub'],
  [/^\/classes/, 'school'],
  [/^\/courses/, 'auto_stories'],
  [/^\/assignments\/question-bank/, 'help_center'],
  [/^\/assignments/, 'fact_check'],
  [/^\/competency/, 'radar'],
];

/** The Material Symbols name that tells what kind of page a link opens. */
export function siteLinkIcon(href: string): string {
  return LINK_ICONS.find(([pattern]) => pattern.test(href))?.[1] ?? 'open_in_new';
}

/** Only an address inside this website may be followed from an answer. */
export function isInternalLink(href: string | undefined): href is string {
  return Boolean(href) && /^\/(?![/\\])/.test(href as string);
}

/** POST /api/v1/assistant/site-help */
export async function askSiteHelp(input: { message: string; page: string; locale: string }): Promise<SiteHelp> {
  const { data } = await api.post<ApiResponse<unknown>>('/assistant/site-help', input, { timeout: 60_000 });
  return siteHelpSchema.parse(data.data);
}
