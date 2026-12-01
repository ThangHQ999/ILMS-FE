import assert from 'node:assert/strict';
import test from 'node:test';
import { api } from '@/lib/axios';
import { saveGraphSafely, type GraphSavePreview } from '@/lib/graph-save';
import en from '@/messages/en.json';
import vi from '@/messages/vi.json';
import { ApiError } from '@/types/common';

const ENDPOINT = '/knowledge-graphs/courses/c1/import-json';
const RISKY = {
  changed: [{ nodeId: 'n1', label: 'AVL', oldCode: 'INGESTION_a', newCode: 'n1', questionCount: 3 }],
  removed: [{ conceptId: 'INGESTION_b', label: 'Heap', questionCount: 1 }],
  addedCount: 1,
  requiresConfirmation: true,
};
const CLEAN = { changed: [], removed: [], addedCount: 0, requiresConfirmation: false };

function setup(options: { preview?: unknown; previewStatus?: number; isConfirmed?: boolean; saveErrors?: ApiError[] }) {
  const log: string[] = [];
  const saved: Array<Record<string, unknown>> = [];
  const asked: GraphSavePreview[] = [];
  api.defaults.adapter = async (config) => {
    log.push(config.url ?? '');
    // The shared interceptor turns an HTTP failure like this into an ApiError.
    if (options.previewStatus) throw { message: 'x', response: { status: options.previewStatus, data: {} } };
    return {
      data: { status: 200, message: '', data: options.preview ?? CLEAN, timestamp: '' },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  };
  const errors = [...(options.saveErrors ?? [])];
  const run = () =>
    saveGraphSafely({
      endpoint: ENDPOINT,
      body: { title: 't' },
      save: async (body) => {
        saved.push(body);
        const error = errors.shift();
        if (error) throw error;
        return 'ok';
      },
      confirm: async (preview) => {
        asked.push(preview);
        return options.isConfirmed ?? true;
      },
    });
  return { run, log, saved, asked };
}

test('a harmless change previews and saves without the confirm flag', async () => {
  const { run, log, saved, asked } = setup({});
  assert.deepEqual(await run(), { status: 'saved', value: 'ok' });
  assert.deepEqual(log, [`${ENDPOINT}/preview`]);
  assert.deepEqual(saved, [{ title: 't' }]);
  assert.equal(asked.length, 0);
});

test('a destructive change saves only after confirmation, with confirmCodeChanges', async () => {
  const cancelled = setup({ preview: RISKY, isConfirmed: false });
  assert.deepEqual(await cancelled.run(), { status: 'cancelled' });
  assert.equal(cancelled.saved.length, 0);

  const confirmed = setup({ preview: RISKY });
  await confirmed.run();
  assert.deepEqual(confirmed.saved, [{ title: 't', confirmCodeChanges: true }]);
});

test('replacing document graphs needs confirmation but does not confirm code changes', async () => {
  const preview = { ...CLEAN, replacedDocuments: [{ materialId: 'm1', title: 'Chapter 1.docx' }] };

  const cancelled = setup({ preview, isConfirmed: false });
  assert.deepEqual(await cancelled.run(), { status: 'cancelled' });
  assert.equal(cancelled.saved.length, 0);
  assert.equal(cancelled.asked.length, 1);

  const confirmed = setup({ preview });
  assert.equal((await confirmed.run()).status, 'saved');
  assert.deepEqual(confirmed.saved, [{ title: 't' }]);
});

test('nothing is saved when the preview fails or answers an unknown shape', async () => {
  for (const [options, reason] of [
    [{ previewStatus: 502 }, 'aiUnavailable'],
    [{ previewStatus: 500 }, 'previewFailed'],
    [{ previewStatus: 404 }, 'previewFailed'],
    [{ preview: { unexpected: true } }, 'previewFailed'],
  ] as const) {
    const attempt = setup(options);
    assert.deepEqual(await attempt.run(), { status: 'failed', reason });
    assert.equal(attempt.saved.length, 0);
  }
});

test('409 asks again once, 502 reports the AI service, other errors reach the caller', async () => {
  const conflict = new ApiError('x', 409, undefined, undefined, 'CONCEPT_CODES_WOULD_CHANGE');
  const retried = setup({ saveErrors: [conflict] });
  assert.equal((await retried.run()).status, 'saved');
  assert.equal(retried.asked.length, 1);
  assert.deepEqual(retried.saved[1], { title: 't', confirmCodeChanges: true });
  assert.equal(retried.log.length, 2);

  await assert.rejects(setup({ saveErrors: [conflict, conflict] }).run(), ApiError);
  assert.deepEqual(await setup({ saveErrors: [new ApiError('x', 502)] }).run(), {
    status: 'failed',
    reason: 'aiUnavailable',
  });
  await assert.rejects(setup({ saveErrors: [new ApiError('boom', 400)] }).run(), /boom/);
});

test('graphSave messages are symmetric', () => {
  assert.deepEqual(Object.keys(vi.graphSave).sort(), Object.keys(en.graphSave).sort());
});
