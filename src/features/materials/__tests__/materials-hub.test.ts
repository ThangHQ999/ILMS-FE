/** Pure logic and server rendering of the materials hub. It does not verify interaction. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { ConfirmProvider } from '@/components/shared/ConfirmProvider';
import en from '@/messages/en.json';
import vi from '@/messages/vi.json';
import { IssuesTab } from '../components/hub/IssuesTab';
import { JobList } from '../components/hub/JobList';
import { JobProgress } from '../components/hub/JobProgress';
import { ReviewBar } from '../components/hub/ReviewBar';
import { ingestionJobSummarySchema, type IngestionDraft } from '../schemas/ingestion.schema';
import { acknowledgeableIds, groupDraftIssues } from '../utils/draft-issues';
import { addRelationToDraft, deleteEntityFromDraft, updateEntityInDraft, type DraftGraphData } from '../utils/draft-graph-crud';
import { adoptServerDraft, applySavedDraft, fromServerDraft } from '../utils/draft-sync';
import { relationView, toEditorGraph, toStoredGraph, UnsupportedRelationError } from '../utils/draft-relations';
import { countJobs, pipelineStep, visibleJobs } from '../utils/job-list';

function render(element: ReturnType<typeof createElement>, locale: 'en' | 'vi' = 'en'): string {
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, {
      locale,
      messages: locale === 'en' ? en : vi,
      timeZone: 'Asia/Ho_Chi_Minh',
      onError: (error) => {
        throw error;
      },
      children: createElement(ConfirmProvider, { children: element }),
    })
  );
}

const JOBS = [
  { jobId: '1', title: 'Genetics.docx', status: 'COMPLETED', courseTitle: 'Biology' },
  { jobId: '2', title: 'History.docx', status: 'AWAITING_REVIEW', updatedAt: '2026-11-28T10:00:00' },
  { jobId: '3', title: 'Sorting.docx', status: 'FAILED' },
].map((job) => ingestionJobSummarySchema.parse(job));

const draft = (revision: number, hash: string, name: string): IngestionDraft => ({
  id: `r${revision}`,
  revision,
  hash,
  reviewStatus: 'PENDING_REVIEW',
  graph: { name },
  source: {},
});

test('puts documents to review first, counts them and searches by course', () => {
  assert.deepEqual(visibleJobs(JOBS, 'all', '').map((job) => job.jobId), ['2', '1', '3']);
  assert.deepEqual(visibleJobs(JOBS, 'all', 'biolo').map((job) => job.jobId), ['1']);
  assert.deepEqual(countJobs(JOBS), { all: 3, review: 1, active: 0, published: 1, failed: 1 });
  assert.equal(pipelineStep('AWAITING_REVIEW'), 2);
  assert.equal(pipelineStep('SUCCESS'), 4);
  assert.equal(pipelineStep('FAILED', 'AI_DRAFT'), 1);
});

test('names the item behind each issue and lists blockers first', () => {
  const graph = { entities: [{ id: 'c', name: 'DNA', exercises: [{ id: 'x1' }, { id: 'x2' }] }], topics: [{ id: 't', name: 'Cells' }] };
  const blockers = [
    { id: 'a', code: 'MISSING_REQUIRED_FIELD', targetId: 'x2', message: 'content is required' },
    { id: 'b', code: 'EMPTY_TOPIC', targetId: 't', message: 'Topic requires a concept and source chunk' },
  ];
  const warnings = [{ id: 'w', code: 'SOURCE_REVIEW', targetId: 'graph', message: 'Check evidence' }];
  const groups = groupDraftIssues(blockers, warnings, graph);
  assert.deepEqual(groups.map((group) => group.isBlocker), [true, true, false]);
  assert.deepEqual(groups[0].items[0].node, { kind: 'exercise', position: 2, conceptName: 'DNA', name: '' });
  assert.equal(groups[2].items[0].node, null);
  assert.deepEqual(acknowledgeableIds(warnings), ['w']);

  const html = render(createElement(IssuesTab, { groups, notes: [], onShow: () => {} }), 'vi');
  assert.ok(html.includes('DNA · Bài tập 2') && html.includes('Chủ đề: Cells') && html.includes('Check evidence'));
});

test('a server refresh never overwrites unsaved edits', () => {
  const clean = fromServerDraft('j', draft(1, 'h1', 'one'));
  const dirty = { ...clean, text: '{"name":"mine"}' };
  assert.equal(adoptServerDraft(dirty, 'j', draft(2, 'h2', 'theirs')), dirty);
  assert.equal(adoptServerDraft(clean, 'j', draft(2, 'h2', 'theirs'))?.draft.revision, 2);
  assert.equal(adoptServerDraft(clean, 'j', draft(1, 'h1', 'one')), clean);
  assert.equal(adoptServerDraft(dirty, 'other', draft(1, 'h9', 'x'))?.jobId, 'other');
  // Text typed while saving stays, based on the revision that was just stored.
  const saved = applySavedDraft({ ...dirty, text: '{"name":"newer"}' }, draft(2, 'h2', 'mine'), dirty.text);
  assert.equal(saved.text, '{"name":"newer"}');
  assert.equal(saved.draft.revision, 2);
  assert.notEqual(saved.text, saved.savedText);
});

test('approval is the single primary action and is blocked while errors remain', () => {
  const blocked = render(createElement(ReviewBar, { blockerCount: 13, isBusy: false, onDecide: () => {} }));
  assert.ok(blocked.includes('Fix 13 errors before publishing'));
  assert.match(blocked, /<button[^>]*disabled=""[^>]*>Approve and publish/);
  const ready = render(createElement(ReviewBar, { blockerCount: 0, isBusy: false, onDecide: () => {} }));
  assert.doesNotMatch(ready, /disabled=""/);
});

test('the list shows course and date, and tells empty apart from failed', () => {
  const props = { jobs: JOBS, selectedJobId: '2', onSelect: () => {}, isLoading: false, isError: false, onRetry: () => {} };
  const html = render(createElement(JobList, props), 'vi');
  assert.ok(html.includes('Biology') && html.includes('28/11/2026') && html.includes('Cần duyệt 1'));
  assert.ok(render(createElement(JobList, { ...props, jobs: [] })).includes(en.materialsHub.list.empty));
  assert.ok(render(createElement(JobList, { ...props, jobs: [], isError: true })).includes(en.materialsHub.list.error));
  assert.equal(render(createElement(JobProgress, { status: 'SUCCESS' })), '');
});

test('the draft repair dialog never writes to a course graph and never picks one', () => {
  const source = readFileSync(new URL('../components/hub/modals/DraftAiRepairModal.tsx', import.meta.url), 'utf-8');
  assert.ok(!/useApplyAiRepair|apply-ai-repair|applyAiRepair/.test(source));
  assert.ok(!source.includes('opts[0]') && !source.includes('courseOptions[0]'));
});

/** The shape the validator stores: relations link concept ids. */
const STORED_GRAPH = {
  entities: [
    { id: 'a', name: 'DNA', definition: { id: 'd', content: 'Carries genes' } },
    { id: 'b', name: 'RNA' },
  ],
  topics: [{ name: 'Cells', concepts_included: ['DNA'] }],
  knowledge_relations: [{ id: 'r', kind: 'REQUIRES', source_id: 'a', target_id: 'b' }],
} as unknown as DraftGraphData;

test('renaming or deleting a concept works on stored relations', () => {
  const renamed = updateEntityInDraft(STORED_GRAPH, 0, { name: 'Deoxyribose' });
  assert.deepEqual(renamed.entities?.[0].definition, { id: 'd', content: 'Carries genes' });
  assert.deepEqual(renamed.topics?.[0].concepts_included, ['Deoxyribose']);
  assert.equal(relationView(renamed.knowledge_relations?.[0], renamed.entities ?? []).source, 'Deoxyribose');
  assert.equal(deleteEntityFromDraft(STORED_GRAPH, 0).knowledge_relations?.length, 0);
});

test('the content tab names both ends of a relation and hides editing from readers', async () => {
  // The shared component barrel pulls in a stylesheet, which Node cannot load.
  require.extensions['.css'] = () => {};
  const { DraftEntitiesChecklist } = await import('../components/hub/DraftEntitiesChecklist');
  const props = { draft: draft(1, 'h', 'x'), text: JSON.stringify(STORED_GRAPH) };
  const html = render(createElement(DraftEntitiesChecklist, { ...props, editable: true }), 'vi');
  assert.ok(html.includes('DNA → RNA') && html.includes('REQUIRES') && html.includes('Khái niệm (2)'));
  assert.ok(html.includes(vi.materialsHub.content.addConcept));
  const readOnly = render(createElement(DraftEntitiesChecklist, props));
  assert.ok(!readOnly.includes(en.materialsHub.content.addConcept) && !readOnly.includes('aria-label="Delete'));
});

test('relations are edited by name and stored by id', () => {
  const editor = toEditorGraph(STORED_GRAPH) as DraftGraphData;
  assert.equal(editor.knowledge_relations?.[0].source, 'DNA');

  // A rename keeps the link; a relation added in the browser, to a new concept, gets ids.
  const renamed = updateEntityInDraft(editor, 0, { name: 'Deoxyribose' });
  renamed.entities!.push({ name: 'Protein' });
  const next = addRelationToDraft(renamed, { source: 'RNA', target: 'Protein', relation_type: 'USES' });
  let id = 0;
  const stored = toStoredGraph(next, () => `new-${++id}`) as unknown as {
    entities: Array<{ id: string; name: string }>;
    knowledge_relations: Array<Record<string, unknown>>;
  };
  assert.equal(stored.entities[2].id, 'new-1');
  assert.deepEqual(stored.knowledge_relations, [
    { id: 'r', source_id: 'a', target_id: 'b', kind: 'REQUIRES', description: '' },
    { id: 'new-2', source_id: 'b', target_id: 'new-1', kind: 'USES', description: '' },
  ]);
  // Loading a draft is not an edit, and the caller's graph is left alone.
  assert.equal(next.entities![2].name, 'Protein');
  assert.equal((next.entities![2] as { id?: string }).id, undefined);
});

test('a relation the server would reject is named instead of being dropped', () => {
  const graph = { ...STORED_GRAPH, knowledge_relations: [{ source: 'DNA', target: 'RNA', relation_type: 'CAUSES' }] };
  assert.throws(() => toStoredGraph(graph), (error) => error instanceof UnsupportedRelationError && error.relation === 'DNA → RNA (CAUSES)');
});
