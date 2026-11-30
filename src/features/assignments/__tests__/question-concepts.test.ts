import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { api } from '@/lib/axios';
import en from '@/messages/en.json';
import { ConceptPicker } from '../components/question-bank/ConceptPicker';
import { conceptCatalogKeys } from '../hooks/useConceptCatalog';
import type { QuestionRequestDTO } from '../schemas/quiz.schema';
import { getCourseConceptCatalog } from '../services/concept-catalog.service';
import {
  createBankQuestion,
  getQuestionDetail,
  getQuestionsPage,
  updateBankQuestion,
} from '../services/question-bank.service';
import {
  conceptsUpdateFields,
  normalizeConceptMappings,
  resolveDraftConcepts,
  toggleConceptMapping,
} from '../utils/concept-mapping';

/** Shape returned by the backend: ConceptMappingDTO has no `id` field. */
const BACKEND_QUESTION = {
  id: '11111111-1111-1111-1111-111111111111',
  content: 'What is an AVL rotation?',
  questionType: 'SINGLE_CHOICE',
  difficultyLevel: 'MEDIUM',
  optionA: 'A',
  optionB: 'B',
  correctAnswer: 'A',
  concepts: [{ conceptId: 'INGESTION_avl', name: 'AVL' }],
};

interface SentRequest {
  url: string;
  params: Record<string, unknown>;
  body: Record<string, unknown>;
}

function respondWith(data: unknown): SentRequest[] {
  const sent: SentRequest[] = [];
  api.defaults.adapter = async (config) => {
    sent.push({
      url: config.url ?? '',
      params: config.params ?? {},
      body: typeof config.data === 'string' ? JSON.parse(config.data) : {},
    });
    return {
      data: { status: 200, message: 'OK', data, timestamp: '2026-11-29T00:00:00' },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  };
  return sent;
}

const EDIT_PAYLOAD: QuestionRequestDTO = {
  content: 'What is an AVL rotation?',
  answers: [
    { content: 'A', isCorrect: true },
    { content: 'B', isCorrect: false },
  ],
};

test('B0.1: a tagged bank question is listed and keeps its concept codes', async () => {
  respondWith({ items: [BACKEND_QUESTION], totalElements: 1, totalPages: 1, pageNumber: 1 });
  const page = await getQuestionsPage();
  assert.equal(page.items.length, 1, 'tagged question must not be dropped by schema parsing');
  assert.deepEqual(page.items[0].conceptIds, ['INGESTION_avl']);
  assert.equal(page.items[0].concepts[0].name, 'AVL');
});

test('B0.1: mapping metadata survives a read followed by a save', async () => {
  const concepts = [
    { conceptId: 'INGESTION_avl', name: 'AVL', isPrimary: false, source: 'AI', confidence: 0.42 },
  ];
  respondWith({ ...BACKEND_QUESTION, concepts });
  const question = await getQuestionDetail(BACKEND_QUESTION.id);
  const added = toggleConceptMapping(question.concepts, {
    canonicalCode: 'INGESTION_heap',
    label: 'Heap',
  });

  const sent = respondWith(BACKEND_QUESTION);
  await updateBankQuestion(question.id, { ...EDIT_PAYLOAD, ...conceptsUpdateFields(true, added) });

  assert.deepEqual(sent[0].body.concepts, [
    ...concepts,
    { conceptId: 'INGESTION_heap', name: 'Heap' },
  ]);
  assert.ok(!('conceptIds' in sent[0].body));
});

test('update semantics: untouched concepts are omitted, an emptied selection sends []', async () => {
  const current = [{ conceptId: 'INGESTION_avl', name: 'AVL' }];

  let sent = respondWith(BACKEND_QUESTION);
  await updateBankQuestion('q1', { ...EDIT_PAYLOAD, ...conceptsUpdateFields(false, current) });
  assert.ok(!('concepts' in sent[0].body), 'omitted concepts keep the stored mappings');
  assert.ok(!('conceptIds' in sent[0].body));

  sent = respondWith(BACKEND_QUESTION);
  await updateBankQuestion('q1', { ...EDIT_PAYLOAD, ...conceptsUpdateFields(true, []) });
  assert.deepEqual(sent[0].body.concepts, []);
});

test('creating a tagged question succeeds and sends canonical codes', async () => {
  const sent = respondWith(BACKEND_QUESTION);
  const created = await createBankQuestion({
    ...EDIT_PAYLOAD,
    concepts: [{ conceptId: 'INGESTION_avl', name: 'AVL' }],
  });
  assert.deepEqual(sent[0].body.concepts, [{ conceptId: 'INGESTION_avl', name: 'AVL' }]);
  assert.ok(!('conceptIds' in sent[0].body));
  assert.deepEqual(created.conceptIds, ['INGESTION_avl']);
});

test('B0.2: concept options come from the course catalog, with an optional classId', async () => {
  const catalog = { courseId: 'c1', concepts: [{ canonicalCode: 'INGESTION_avl', label: 'AVL' }] };

  let sent = respondWith(catalog);
  assert.deepEqual(await getCourseConceptCatalog('c1'), catalog.concepts);
  assert.equal(sent[0].url, '/courses/c1/assessment-concepts');
  assert.deepEqual(sent[0].params, {});

  sent = respondWith(catalog);
  await getCourseConceptCatalog('c1', 'k1');
  assert.deepEqual(sent[0].params, { classId: 'k1' });
});

test('concept picker renders catalog states with the real messages', () => {
  const render = (courseId: string, catalog?: Array<{ canonicalCode: string; label: string }>) => {
    const client = new QueryClient();
    if (catalog) client.setQueryData(conceptCatalogKeys.detail(courseId, ''), catalog);
    const picker = createElement(ConceptPicker, {
      courseId,
      selected: [
        { conceptId: 'INGESTION_avl', name: 'AVL' },
        { conceptId: 'old-row-id', name: 'Old tag' },
      ],
      onChange: () => {},
    });
    return renderToStaticMarkup(
      createElement(NextIntlClientProvider, {
        locale: 'en',
        messages: en,
        timeZone: 'Asia/Ho_Chi_Minh',
        onError: (error) => {
          throw error;
        },
        children: createElement(QueryClientProvider, { client, children: picker }),
      })
    );
  };

  assert.ok(render('').includes('Choose a course to tag concepts.'));
  assert.ok(render('c1').includes('Loading course concepts'));
  assert.ok(render('c1', []).includes('no published concepts yet'));

  const ready = render('c1', [
    { canonicalCode: 'INGESTION_avl', label: 'AVL' },
    { canonicalCode: 'INGESTION_heap', label: 'Heap' },
  ]);
  assert.match(ready, /aria-pressed="true"[^>]*>.*?AVL/);
  assert.match(ready, /aria-pressed="false"[^>]*>Heap/);
  // A tag outside the catalog stays visible and removable.
  assert.ok(ready.includes('aria-label="Remove concept Old tag"'));
  assert.ok(ready.includes('not in this course'));
});

test('concept helpers tolerate junk entries and keep only catalog codes from AI drafts', () => {
  assert.deepEqual(
    normalizeConceptMappings([null, { id: 'row-id', name: 'no code' }, { conceptId: ' x ' }, { conceptId: 'x' }]),
    [{ conceptId: 'x', name: 'x' }]
  );
  assert.deepEqual(normalizeConceptMappings(undefined), []);

  const catalog = [{ canonicalCode: 'known', label: 'Known label' }];
  const selected = [{ conceptId: 'picked', name: 'Picked' }];
  assert.deepEqual(
    resolveDraftConcepts(
      [{ conceptId: 'CONCEPT_1', name: 'placeholder' }, { conceptId: 'known', name: 'old', source: 'AI' }],
      selected,
      catalog
    ),
    [{ conceptId: 'known', name: 'Known label', source: 'AI' }]
  );
  assert.deepEqual(
    resolveDraftConcepts([{ conceptId: 'CONCEPT_1', name: 'placeholder' }], selected, catalog),
    selected
  );
});
