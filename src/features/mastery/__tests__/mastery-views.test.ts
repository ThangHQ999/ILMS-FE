/**
 * Server-renders the teacher views with the real message files: catches missing message keys,
 * broken ICU strings and the accessible names. It does not verify layout or interaction.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import en from '@/messages/en.json';
import vi from '@/messages/vi.json';
import { ApiError } from '@/types/common';
import { KnowledgeGapsPanel } from '../components/teacher/KnowledgeGapsPanel';
import { MasteryMatrixView } from '../components/teacher/MasteryMatrixView';
import { MasteryToolbar } from '../components/teacher/MasteryToolbar';
import { MatrixTooltip } from '../components/teacher/MatrixTooltip';
import { StudentMasteryContent } from '../components/teacher/StudentMasteryContent';
import { MasteryLegend } from '../components/shared/MasteryLegend';
import {
  classGapsSchema,
  classHeatmapSchema,
  studentMasterySchema,
} from '../schemas/mastery.schema';
import { CELL, GAPS, HEATMAP, STUDENT } from './mastery-fixtures';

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

type MatrixProps = Parameters<typeof MasteryMatrixView>[0];

function matrix(overrides: Partial<MatrixProps> = {}, locale: 'en' | 'vi' = 'en'): string {
  const props: MatrixProps = {
    classId: 'k1',
    query: {
      data: classHeatmapSchema.parse(HEATMAP),
      error: null,
      isError: false,
      isFetching: false,
      refetch: noop,
    },
    preview: 'live',
    search: '',
    level: 'ALL',
    page: 0,
    onPageChange: noop,
    onClearSearch: noop,
    onClearLevel: noop,
    onSelect: noop,
    ...overrides,
  };
  return render(createElement(MasteryMatrixView, props), locale);
}

test('matrix renders a semantic table with value and level in each cell name', () => {
  const html = matrix();
  assert.match(html, /<caption class="sr-only">/);
  assert.match(html, /scope="col"/);
  assert.match(html, /scope="row"/);
  assert.ok(html.includes('aria-label="An Nguyen, AVL: 45%, Developing, Small sample"'));
  assert.ok(html.includes('aria-label="An Nguyen, Heap: no data, Not started"'));
  // Exactly one cell is in the tab order; arrows reach the others.
  assert.equal(html.match(/data-cell="[^"]+" tabindex="0"/g)?.length, 1);
  // The footer shows the server's whole-class average, not the 45% of the visible page.
  assert.match(html, /<tfoot[\s\S]*78%[\s\S]*40\/60 with data[\s\S]*<\/tfoot>/);
  assert.ok(html.includes('Page 1 of 2'));
  assert.ok(!html.includes('memory fading'));
});

test('matrix marks fading cells and grays the table while refreshing', () => {
  const data = classHeatmapSchema.parse({
    ...HEATMAP,
    students: {
      ...HEATMAP.students,
      items: [
        { ...HEATMAP.students.items[0], conceptMastery: [{ ...CELL, isForgetting: true }] },
      ],
    },
  });
  const html = matrix({ query: { data, error: null, isError: false, isFetching: true, refetch: noop } });
  assert.ok(html.includes('memory fading'));
  assert.ok(html.includes('outline-dashed'));
  assert.ok(html.includes('opacity-70'));
});

test('matrix renders each non-data state with its own action', () => {
  const empty = { error: null, isError: false, isFetching: false, refetch: noop };
  assert.ok(matrix({ query: { ...empty, data: undefined } }).includes('role="status"'));

  const forbidden = matrix({
    query: { ...empty, data: undefined, isError: true, error: new ApiError('raw', 403) },
  });
  assert.ok(forbidden.includes('You do not have permission'));
  assert.ok(forbidden.includes('Try again'));
  assert.ok(!forbidden.includes('raw'));

  const zero = matrix({
    query: { ...empty, data: classHeatmapSchema.parse({ ...HEATMAP, concepts: [] }) },
  });
  assert.ok(zero.includes('href="/classes/k1?tab=assignments"'));
  assert.ok(zero.includes('href="/assignments/question-bank"'));

  assert.ok(matrix({ preview: 'filtered', search: 'zz' }).includes('Clear search'));
  assert.ok(matrix({ level: 'MASTERED' }).includes('Show all levels'));
});

test('gaps panel shows the share below threshold and a named drill-down button', () => {
  const data = classGapsSchema.parse({
    ...GAPS,
    gaps: [{ ...GAPS.gaps[0], noQuestionAvailable: true }],
    atRiskStudents: [{ ...GAPS.atRiskStudents[0], forgettingCount: 2 }],
  });
  const query = { data, error: null, isError: false, isFetching: false, refetch: noop };
  const html = render(createElement(KnowledgeGapsPanel, { query, preview: 'live', onSelect: noop }));
  assert.ok(html.includes('aria-label="AVL: 75% of students below the threshold"'));
  assert.ok(html.includes('3/4 students below'));
  assert.ok(html.includes('No practice question available'));
  assert.ok(html.includes('aria-label="View details of An Nguyen"'));
  assert.ok(html.includes('2 fading concepts'));

  const failed = render(
    createElement(KnowledgeGapsPanel, {
      query: { ...query, data: undefined, isError: true },
      preview: 'live',
      onSelect: noop,
    })
  );
  assert.ok(failed.includes('Could not load the class gaps'));
});

test('drawer content shows history with today’s fields, and review data when sent', () => {
  const base = render(
    createElement(StudentMasteryContent, {
      data: studentMasterySchema.parse(STUDENT),
      initialConceptId: 'INGESTION_avl',
    })
  );
  assert.ok(base.includes('Quiz 1'));
  assert.ok(base.includes('Wrong or blank'));
  assert.ok(base.includes('1 of 2 graded answers correct'));
  assert.ok(!base.includes('Next review'));

  const full = studentMasterySchema.parse({
    ...STUDENT,
    engine: 'ema',
    dueCount: 1,
    classAverageOverall: 61,
    concepts: [
      {
        ...STUDENT.concepts[0],
        retention: 30,
        isForgetting: true,
        trend: 'DECLINING',
        nextReviewAt: '2026-11-25T08:00:00+07:00',
        trendPoints: [
          { date: '2026-11-01', mastery: 60 },
          { date: '2026-11-20', mastery: 45 },
        ],
        practiceEvidence: [
          { sessionId: 'p1', questionId: 'x', submittedAt: '2026-11-21T09:00:00+07:00', correct: true },
        ],
      },
    ],
  });
  for (const locale of ['en', 'vi'] as const) {
    const html = render(
      createElement(StudentMasteryContent, { data: full, initialConceptId: null }),
      locale
    );
    assert.ok(html.includes('<polyline'));
    assert.ok(html.includes(locale === 'en' ? 'Next review' : 'Lịch ôn tiếp theo'));
  }
});

test('toolbar controls are labelled and the shared tooltip repeats the cell facts', () => {
  const toolbar = render(
    createElement(MasteryToolbar, {
      courses: [{ id: 'c1', name: 'Data structures', code: 'CS201' }],
      params: { courseId: 'c1', view: 'table', level: 'ALL', search: '', student: '', page: 0 },
      searchResetKey: 0,
      onCourseChange: noop,
      onViewChange: noop,
      onLevelChange: noop,
      onSearchChange: noop,
    })
  );
  assert.match(toolbar, /<label[^>]*>Course<select/);
  assert.match(toolbar, /<label for="[^"]+"[^>]*>Search student<\/label>/);
  assert.ok(toolbar.includes('aria-pressed="true"'));
  assert.ok(toolbar.includes('CS201 · Data structures'));

  const tooltip = render(
    createElement(MatrixTooltip, {
      target: {
        studentName: 'An Nguyen',
        conceptName: 'AVL',
        value: { ...classHeatmapSchema.parse(HEATMAP).students.items[0].conceptMastery[0] },
        top: 0,
        left: 0,
      },
    })
  );
  assert.ok(tooltip.includes('2 graded answers'));
  assert.ok(tooltip.includes('aria-hidden="true"'));
});

test('Vietnamese locale renders the matrix and legend without missing messages', () => {
  assert.ok(matrix({}, 'vi').includes('Trang 1/2'));
  assert.ok(render(createElement(MasteryLegend), 'vi').includes('Làm chủ'));
});
