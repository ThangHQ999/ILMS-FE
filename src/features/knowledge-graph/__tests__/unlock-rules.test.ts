import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateUnlocks, type MasteryConcept, type MasteryLink } from '../model/unlock-rules';

const concept = (id: string, extra: Partial<MasteryConcept> = {}): MasteryConcept => ({
  id,
  label: id,
  hasQuestions: true,
  ...extra,
});
const scored = (id: string, percent: number) => concept(id, { percent, evidenceCount: 3 });
const before = (source: string, target: string, isPrerequisite = true): MasteryLink => ({
  id: `${source}-${target}`,
  source,
  target,
  relation: isPrerequisite ? 'PREREQUISITE' : 'RELATED_TO',
  isPrerequisite,
});
const states = (result: ReturnType<typeof evaluateUnlocks>) =>
  Object.fromEntries([...result.progress].map(([id, item]) => [id, item.state]));

test('a concept stays locked until every prerequisite reaches the pass mark', () => {
  const links = [before('a', 'c'), before('b', 'c')];
  const locked = evaluateUnlocks([scored('a', 80), scored('b', 69), concept('c')], links);
  assert.deepEqual(states(locked), { a: 'passed', b: 'learning', c: 'locked' });
  assert.deepEqual(locked.progress.get('c')?.blockerIds, ['b']);

  const open = evaluateUnlocks([scored('a', 90), scored('b', 70), concept('c')], links);
  assert.deepEqual(states(open), { a: 'mastered', b: 'passed', c: 'ready' });
  assert.deepEqual([open.unlockedCount, open.passedCount, open.nextId], [3, 2, 'c']);
});

test('only prerequisite links lock, and roots are always open', () => {
  const result = evaluateUnlocks([concept('a'), concept('b')], [before('a', 'b', false)]);
  assert.deepEqual(states(result), { a: 'ready', b: 'ready' });
});

test('a prerequisite without questions is looked through', () => {
  const links = [before('a', 'b'), before('b', 'c')];
  const waiting = evaluateUnlocks([concept('a'), concept('b', { hasQuestions: false }), concept('c')], links);
  assert.deepEqual(waiting.progress.get('c')?.blockerIds, ['a']);
  assert.equal(waiting.progress.get('b')?.state, 'noQuestions');

  const done = evaluateUnlocks([scored('a', 75), concept('b', { hasQuestions: false }), concept('c')], links);
  assert.equal(done.progress.get('c')?.state, 'ready');
});

test('a prerequisite with questions that cannot be practised is looked through', () => {
  const closed = concept('a', { hasQuestions: true, hasPracticeQuestions: false });
  const result = evaluateUnlocks([closed, concept('b')], [before('a', 'b')]);
  assert.deepEqual(states(result), { a: 'noQuestions', b: 'ready' });

  // Once someone has a score on it (from a quiz), it counts again.
  const scoredClosed = { ...closed, percent: 40, evidenceCount: 1 };
  assert.deepEqual(states(evaluateUnlocks([scoredClosed, concept('b')], [before('a', 'b')])),
    { a: 'learning', b: 'locked' });
});

test('a prerequisite loop does not lock anyone, but what feeds it still does', () => {
  const links = [before('a', 'b'), before('b', 'a'), before('root', 'a')];
  const result = evaluateUnlocks([concept('a'), concept('b'), concept('root')], links);
  assert.equal(result.progress.get('b')?.state, 'ready');
  assert.deepEqual(result.progress.get('a')?.blockerIds, ['root']);
});

test('own work is never locked again, and forgetting only marks it for review', () => {
  const links = [before('a', 'b')];
  const result = evaluateUnlocks(
    [scored('a', 20), concept('b', { percent: 75, evidenceCount: 2, isForgetting: true })],
    links,
  );
  assert.deepEqual(result.progress.get('b'), { state: 'passed', blockerIds: [], needsReview: true });
});

test('nothing locks outside a learner view', () => {
  const result = evaluateUnlocks([concept('a'), concept('b')], [before('a', 'b')], false);
  assert.deepEqual(states(result), { a: 'ready', b: 'ready' });
});

test('the suggestion is the open concept most others depend on', () => {
  const links = [before('x', 'y'), before('y', 'z')];
  const result = evaluateUnlocks([concept('lonely'), concept('x'), concept('y'), concept('z')], links);
  assert.equal(result.nextId, 'x');
});
