import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import vi from '@/messages/vi.json';
import { api } from '@/lib/axios';
import { ApiError } from '@/types/common';
import { MASTERY_ERROR_CODES } from '../constants';
import { MasteryDeltaList } from '../components/shared/MasteryDeltaList';
import { MasteryGraphList } from '../components/shared/MasteryGraphList';
import { PracticeResultView } from '../components/student/PracticeResultView';
import { RecommendationItem } from '../components/student/RecommendationItem';
import { graphHeatmapSchema, practiceSessionSchema, recommendationsSchema } from '../schemas/mastery.schema';
import { getGraphHeatmap } from '../services/mastery.service';
import { createPracticeSession, submitPracticeSession } from '../services/practice.service';
import { masteryErrorCode } from '../utils/error-code';
import { filterWeakGraph, layoutGraph, rootCauseEdgeKeys, weakPrerequisiteLabels } from '../utils/graph-layout';

const noop = () => {};

function render(element: ReactElement, locale: 'en' | 'vi' = 'en'): string {
  return renderToStaticMarkup(
    createElement(NextIntlClientProvider, {
      locale,
      messages: locale === 'en' ? en : vi,
      timeZone: 'Asia/Ho_Chi_Minh',
      onError: (error) => {
        throw error;
      },
      children: element,
    })
  );
}

const node = (id: string, masteryStatus: string, masteryPercent: number | null) => ({
  id,
  conceptId: id,
  label: id.toUpperCase(),
  category: 'General',
  // The default engine sends nulls for the review fields.
  mastery: {
    masteryPercent,
    masteryStatus,
    retention: null,
    isForgetting: null,
    evidenceCount: 1,
    assessedStudents: null,
    totalStudents: null,
  },
  hasQuestions: true,
});
const edge = (source: string, target: string) => ({
  id: `${source}->${target}`,
  source,
  target,
  relation: 'REQUIRES',
  isPrerequisite: true,
});
const GRAPH = graphHeatmapSchema.parse({
  courseId: 'c',
  classId: 'k',
  scope: 'STUDENT',
  studentId: 's',
  nodes: [node('a', 'WEAK', 20), node('b', 'DEVELOPING', 50), node('c', 'MASTERED', 95)],
  edges: [edge('a', 'b'), edge('b', 'c')],
  rootCauseHints: [{ conceptId: 'b', weakPrerequisiteIds: ['a'] }],
});

test('graph layout places dependents to the right and survives a cycle', () => {
  const positions = layoutGraph(GRAPH.nodes, GRAPH.edges);
  assert.ok(positions.get('a')!.x < positions.get('b')!.x);
  assert.ok(positions.get('b')!.x < positions.get('c')!.x);
  assert.equal(layoutGraph(GRAPH.nodes, [edge('a', 'b'), edge('b', 'a')]).size, 3);

  const weak = filterWeakGraph(GRAPH.nodes, GRAPH.edges);
  assert.deepEqual(weak.nodes.map((n) => n.id), ['a', 'b']);
  assert.deepEqual(weak.edges.map((e) => e.id), ['a->b']);
  assert.deepEqual([...rootCauseEdgeKeys(GRAPH.rootCauseHints)], ['a>b']);
  assert.deepEqual(weakPrerequisiteLabels(GRAPH, 'b'), ['A']);

  const html = render(createElement(MasteryGraphList, { graph: GRAPH, nodes: GRAPH.nodes, onSelect: noop }));
  assert.ok(html.includes('Weak prerequisite: A'));
});

test('requests follow the contract for graph scope and practice', async () => {
  const sent: Array<{ url?: string; params?: unknown; body?: string }> = [];
  const replies: Record<string, unknown> = {
    graph: GRAPH,
    submit: { sessionId: 's', status: 'SUBMITTED', scorePercent: 0, correctCount: 0, total: 0, items: [], masteryDelta: [] },
    create: { sessionId: 's', mode: 'CONCEPT', status: 'CREATED', conceptIds: ['a'], questionCount: 3, expiresAt: 'x', reused: false },
  };
  api.defaults.adapter = async (config) => {
    sent.push({ url: config.url, params: config.params, body: config.data as string });
    const url = config.url ?? '';
    const data = url.endsWith('graph') ? replies.graph : url.endsWith('submit') ? replies.submit : replies.create;
    return { data: { status: 200, message: '', data, timestamp: '' }, status: 200, statusText: 'OK', headers: {}, config };
  };

  await getGraphHeatmap('c', 'k', null);
  await getGraphHeatmap('c', 'k', 's');
  await createPracticeSession({ classId: 'k', courseId: 'c', mode: 'CONCEPT', conceptIds: ['a'], clientRequestId: 'r1' });
  await submitPracticeSession('s', [{ questionId: 'q', selectedOptionId: null }]);

  assert.deepEqual(sent[0].params, { classId: 'k', scope: 'CLASS_AVERAGE' });
  assert.deepEqual(sent[1].params, { classId: 'k', scope: 'STUDENT', studentId: 's' });
  assert.equal(JSON.parse(sent[2].body!).clientRequestId, 'r1');
  assert.deepEqual(JSON.parse(sent[3].body!), { answers: [{ questionId: 'q', selectedOptionId: null }] });
});

test('only the documented error names are mapped to messages', () => {
  const error = (code: string) => new ApiError('x', 409, undefined, undefined, code);
  assert.equal(masteryErrorCode(error('MASTERY_ENGINE_DISABLED')), 'MASTERY_ENGINE_DISABLED');
  assert.equal(masteryErrorCode(error('SOMETHING_ELSE')), null);
  assert.equal(masteryErrorCode(new Error('x')), null);
});

test('graph errors are recognised and recommendations without params still read', () => {
  const error = new ApiError('x', 404, undefined, undefined, 'KNOWLEDGE_GRAPH_NOT_FOUND');
  assert.equal(masteryErrorCode(error), 'KNOWLEDGE_GRAPH_NOT_FOUND');
  for (const [locale, messages] of [['en', en], ['vi', vi]] as const) {
    for (const code of Object.values(MASTERY_ERROR_CODES)) {
      assert.ok(code in messages.mastery.errors, `${locale} ${code}`);
    }
  }
  const [theory] = recommendationsSchema.parse({
    enabled: true,
    items: [
      {
        id: 'x',
        type: 'REVIEW_DUE',
        actionType: 'THEORY',
        conceptIds: ['a'],
        conceptNames: ['AVL'],
        reasonCode: 'NO_QUESTION',
        reasonParams: {},
        priority: 80,
        estimatedQuestions: 0,
      },
    ],
  }).items;
  const html = render(
    createElement(RecommendationItem, { item: theory, classId: 'k', isReadOnly: false, isStarting: false, onStart: noop })
  );
  assert.ok(html.includes('href="/classes/k?tab=materials"'));
  assert.ok(!html.includes('about'));
});

test('disabled engine parses, and recommendation actions respect read-only classes', () => {
  assert.equal(recommendationsSchema.parse({ generatedAt: null, enabled: false, items: [] }).enabled, false);
  const [item] = recommendationsSchema.parse({
    enabled: true,
    items: [
      {
        id: 'x',
        type: 'REVIEW_DUE',
        actionType: 'PRACTICE',
        conceptIds: ['a'],
        conceptNames: ['AVL'],
        reasonCode: 'DUE_DAYS',
        reasonParams: { days: 9 },
        priority: 98,
      },
    ],
  }).items;
  const props = { item, classId: 'k', isStarting: false, onStart: noop };
  for (const locale of ['en', 'vi'] as const) {
    assert.ok(render(createElement(RecommendationItem, { ...props, isReadOnly: false }), locale).includes('<button'));
  }
  assert.ok(!render(createElement(RecommendationItem, { ...props, isReadOnly: true })).includes('<button'));
});

test('practice result shows answers, explanation and mastery change', () => {
  const result = {
    sessionId: 's',
    status: 'SUBMITTED' as const,
    scorePercent: 0,
    correctCount: 0,
    total: 1,
    items: [{ questionId: 'q', correct: false, selectedOptionId: null, correctOptionId: 'o1', explanation: 'Because.', conceptIds: ['a'] }],
    masteryDelta: [{ conceptId: 'a', conceptName: 'AVL', before: null, after: 25, statusBefore: null, statusAfter: 'WEAK' as const, correct: 0, total: 1 }],
  };
  const session = practiceSessionSchema.parse({
    sessionId: 's',
    classId: 'k',
    courseId: 'c',
    mode: 'CONCEPT',
    status: 'SUBMITTED',
    expiresAt: 'x',
    questions: [{ id: 'q', content: 'Rotate?', questionType: 'SINGLE_CHOICE', options: [{ id: 'o1', content: 'Left' }] }],
    result,
  });
  const html = render(
    createElement(PracticeResultView, { session, result, backHref: '/competency', isStarting: false, onRetryWrong: noop })
  );
  for (const text of ['Rotate?', 'Left blank', 'Because.', 'Practise wrong answers', '— → 25%']) {
    assert.ok(html.includes(text), text);
  }
  assert.ok(render(createElement(MasteryDeltaList, { items: result.masteryDelta }), 'vi').includes('Mới'));
});
