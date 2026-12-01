import assert from 'node:assert/strict';
import test from 'node:test';
import en from '../../../messages/en.json';
import vi from '../../../messages/vi.json';
import { claimQuotes, fromGraph, toGraph } from '../components/review-preview/graph-adapter';
import { parseGraphText } from '../utils/draft-sync';
import { toStoredGraph } from '../utils/draft-relations';
import { graphLayout } from '../components/review-preview/graph-layout';
import { MOCK_GRAPH, MOCK_SOURCES, mockDraft } from '../components/review-preview/mock-graph';
import {
  blockedConcepts, blockersOf, canPublish, conceptIssues, draftIssues, prerequisiteCycle, type IssueCode,
} from '../components/review-preview/review-checks';
import {
  HAS_STEPS, ITEM_FIELDS, ITEM_KINDS, RELATION_TYPES, STEP_FIELDS, liveItems, nextPending, progressOf, reviewReducer, splitLines,
  type ReviewAction, type ReviewDraft,
} from '../components/review-preview/review-state';

const start = mockDraft();
const run = (draft: ReviewDraft, ...actions: ReviewAction[]) => actions.reduce(reviewReducer, draft);
const concept = (draft: ReviewDraft, id: string) => draft.concepts.find((c) => c.id === id)!;
const item = (draft: ReviewDraft, conceptId: string, id: string) => concept(draft, conceptId).items.find((i) => i.id === id)!;
const codes = (draft: ReviewDraft, id: string) => conceptIssues(draft, concept(draft, id)).map((i) => i.code);

test('the draft is read in the stored shape, with the sentence beside what was taken', () => {
  assert.equal(start.concepts.length, 8);
  const klass = concept(start, 'class');
  assert.deepEqual(klass.items.map((i) => i.kind), ['definition', 'process', 'exercise']);
  assert.equal(klass.topic, 'Bài 2. Khái niệm cơ bản');
  assert.equal(klass.items[0].source, MOCK_SOURCES.k7);
  const exercise = item(start, 'class', 'class-exercise');
  assert.equal(exercise.link, 'class-proc');
  assert.deepEqual(exercise.steps.map((s) => s.fields.action), ['Khai báo ba thuộc tính.', 'Viết phương thức mượn.']);
  assert.equal(concept(start, 'encapsulation').similarTo, 'data-hiding');
  assert.equal(start.relations.length, 4);
});

test('saving what was not touched gives the stored graph back', () => {
  assert.deepEqual(toGraph(start, MOCK_GRAPH), MOCK_GRAPH);
  assert.deepEqual(toGraph(fromGraph(MOCK_GRAPH), MOCK_GRAPH), MOCK_GRAPH);
});

test('every node kind and step field the backend has can be reached from the screen', () => {
  // The backend's NODE_FIELDS, less what the system fills in itself.
  const backend = {
    definition: ['content', 'conditions', 'exceptions'], example: ['title', 'code_snippet', 'explanation'],
    argument: ['hypothesis', 'evidence', 'conclusion'], process: ['name', 'description'], exercise: ['title', 'content', 'difficulty'],
  } as const;
  for (const kind of ITEM_KINDS) assert.deepEqual(ITEM_FIELDS[kind].map((f) => f.key).sort(), [...backend[kind]].sort(), kind);
  assert.deepEqual(STEP_FIELDS.process!.map((f) => f.key).sort(), ['action', 'hint_prompt']);
  assert.deepEqual(STEP_FIELDS.exercise!.map((f) => f.key).sort(), ['action', 'common_mistake', 'expected_outcome', 'socratic_question']);
  assert.deepEqual(ITEM_KINDS.filter(HAS_STEPS), ['process', 'exercise']);
  assert.deepEqual([...RELATION_TYPES].sort(), ['APPLIES_TO', 'CONTRASTS_WITH', 'DEPENDS_ON', 'IS_A', 'PART_OF', 'REQUIRES', 'USES']);
});

test('an edit with steps added, moved and removed saves with steps numbered from 1', () => {
  const steps = item(start, 'class', 'class-proc').steps;
  const edited = run(start, {
    type: 'replaceItem', id: 'class', itemId: 'class-proc', fields: { name: 'Dùng một lớp', description: '' },
    steps: [steps[2], { id: 'new-step', fields: { action: 'Gọi phương thức.', hint_prompt: '' } }, steps[0]],
  });
  const saved = toGraph(edited, MOCK_GRAPH) as { entities: { id: string; processes: { name: string; steps: { id: string; step_number: number }[] }[] }[] };
  const process = saved.entities.find((e) => e.id === 'class')!.processes[0];
  assert.equal(process.name, 'Dùng một lớp');
  assert.deepEqual(process.steps.map((s) => [s.id, s.step_number]), [['class-s3', 1], ['new-step', 2], ['class-s1', 3]]);
  assert.equal(concept(edited, 'class').status, 'pending');
});

test('a new exercise step keeps the link to its process, and unlinking clears it', () => {
  const exercise = item(start, 'class', 'class-exercise');
  const added = run(start, { type: 'replaceItem', id: 'class', itemId: 'class-exercise', fields: exercise.fields, link: 'class-proc',
    steps: [...exercise.steps, { id: 'e3', fields: { action: 'Viết phương thức trả.', expected_outcome: '', socratic_question: '', common_mistake: '' } }] });
  const out = (draft: ReviewDraft) => (toGraph(draft, MOCK_GRAPH) as { entities: { id: string; exercises: { process_id: string | null; exercise_steps: { step_number: number }[] }[] }[] })
    .entities.find((e) => e.id === 'class')!.exercises[0];
  assert.equal(out(added).process_id, 'class-proc');
  assert.deepEqual(out(added).exercise_steps.map((s) => s.step_number), [1, 2, 3]);
  const cleared = run(added, { type: 'replaceItem', id: 'class', itemId: 'class-exercise', fields: exercise.fields, steps: exercise.steps, link: undefined });
  assert.equal(out(cleared).process_id, null);
});

test('dropping a process unlinks the exercise that used it', () => {
  const dropped = run(start, { type: 'toggleItem', id: 'class', itemId: 'class-proc' });
  assert.equal(item(dropped, 'class', 'class-exercise').link, undefined);
  assert.equal(codes(dropped, 'class').includes('LINK_BROKEN'), false);
});

test('a concept has one definition: adding a second is refused and merging folds them together', () => {
  const second = { id: 'd2', kind: 'definition' as const, fields: { content: 'Khác.', conditions: '', exceptions: '' } };
  assert.equal(run(start, { type: 'addItem', id: 'encapsulation', item: second }), start);
  const merged = run(start, { type: 'merge', from: 'data-hiding', into: 'encapsulation' });
  const target = concept(merged, 'encapsulation');
  assert.equal(liveItems(target).filter((i) => i.kind === 'definition').length, 1);
  assert.match(target.items[0].fields.content, /Bọc dữ liệu[\s\S]*\n\nKhông cho bên ngoài/);
  assert.equal(target.items[0].fields.conditions, 'Thuộc tính khai báo private.');
  assert.equal(target.status, 'pending');
  assert.equal(concept(merged, 'data-hiding'), undefined);
  assert.equal(concept(merged, 'encapsulation').similarTo, undefined);
});

test('removing a concept takes its relations, its place in the topic, and nothing else', () => {
  const removed = run(start, { type: 'remove', id: 'inheritance' });
  assert.ok(removed.relations.every((r) => r.from !== 'inheritance' && r.to !== 'inheritance'));
  const saved = toGraph(removed, MOCK_GRAPH) as { entities: { name: string }[]; topics: { concepts_included: string[] }[] };
  assert.ok(!saved.entities.some((e) => e.name === 'Kế thừa'));
  assert.ok(saved.topics.every((t) => !t.concepts_included.includes('Kế thừa')));
  assert.equal(saved.entities.length, 7);
});

test('the summary follows a changed definition, but not one that was left alone', () => {
  const changed = run(start, { type: 'replaceItem', id: 'data-hiding', itemId: 'dh-def', steps: [],
    fields: { content: 'Giấu chi tiết bên trong.', conditions: '', exceptions: '' } });
  const entity = (toGraph(changed, MOCK_GRAPH) as { entities: { id: string; description: string }[] }).entities.find((e) => e.id === 'data-hiding')!;
  assert.equal(entity.description, 'Giấu chi tiết bên trong.');
  const kept = run(start, { type: 'replaceItem', id: 'procedural', itemId: 'procedural-def', steps: [],
    fields: { content: 'Nội dung mới.', conditions: '', exceptions: '' } });
  const own = (toGraph(kept, MOCK_GRAPH) as { entities: { id: string; description: string }[] }).entities.find((e) => e.id === 'procedural')!;
  assert.equal(own.description, 'Chia chương trình thành các hàm.');
});

test('a renamed concept is renamed in its topic; a new one joins the topic it was given', () => {
  const edited = run(start,
    { type: 'rename', id: 'class', name: 'Lớp (Class)' },
    { type: 'addConcept', id: 'n1', name: 'Trừu tượng', topic: 'Bài 2. Khái niệm cơ bản' },
    { type: 'addItem', id: 'n1', item: { id: 'n1-def', kind: 'definition', fields: { content: 'Giữ cái bản chất.', conditions: '', exceptions: '' } } });
  const saved = toGraph(edited, MOCK_GRAPH) as { entities: { id: string; name: string }[]; topics: { name: string; concepts_included: string[] }[] };
  const topic = saved.topics.find((t) => t.name === 'Bài 2. Khái niệm cơ bản')!;
  assert.ok(topic.concepts_included.includes('Lớp (Class)') && !topic.concepts_included.includes('Lớp'));
  assert.ok(topic.concepts_included.includes('Trừu tượng'));
  assert.equal(saved.entities.at(-1)!.id, 'n1');
});

test('a topic left without concepts is not sent, for the backend would refuse it', () => {
  const gone = ['procedural', 'oop'].reduce((draft, id) => run(draft, { type: 'remove', id }), start);
  const saved = toGraph(gone, MOCK_GRAPH) as { topics: { name: string }[] };
  assert.deepEqual(saved.topics.map((t) => t.name), ['Bài 2. Khái niệm cơ bản']);
});

test('what stops a concept from being approved', () => {
  assert.deepEqual(blockedConcepts(start), new Set());
  // A concept with nothing in it: an item cannot stand alone, so the concept must have some or go.
  assert.ok(codes(run(start, { type: 'addConcept', id: 'e', name: 'Mới', topic: '' }), 'e').includes('EMPTY_CONCEPT'));
  assert.ok(codes(run(start, { type: 'rename', id: 'class', name: '  ' }), 'class').includes('NAME_EMPTY'));
  assert.ok(codes(run(start, { type: 'rename', id: 'class', name: 'đóng   GÓI' }), 'class').includes('NAME_DUPLICATE'));
  const blankDefinition = run(start, { type: 'replaceItem', id: 'oop', itemId: 'oop-def', fields: { content: ' ', conditions: '', exceptions: '' }, steps: [] });
  assert.ok(codes(blankDefinition, 'oop').includes('FIELD_REQUIRED'));
  const blankStep = run(start, { type: 'replaceItem', id: 'class', itemId: 'class-proc', fields: { name: 'Tên', description: '' }, steps: [{ id: 's', fields: { action: '', hint_prompt: '' } }] });
  assert.ok(codes(blankStep, 'class').includes('STEP_REQUIRED'));
  const noName = run(start, { type: 'replaceItem', id: 'class', itemId: 'class-proc', fields: { name: '', description: '' }, steps: [] });
  assert.ok(codes(noName, 'class').includes('FIELD_REQUIRED'));
  const allGone = run(start, { type: 'toggleItem', id: 'interface', itemId: 'if-ex' });
  assert.ok(codes(allGone, 'interface').includes('EMPTY_CONCEPT'));
});

test('what only deserves a second look', () => {
  assert.ok(codes(start, 'interface').includes('NO_DEFINITION'));
  const empty = run(start, { type: 'replaceItem', id: 'class', itemId: 'class-proc', fields: { name: 'Tên', description: '' }, steps: [] });
  assert.ok(codes(empty, 'class').includes('PROCESS_WITHOUT_STEPS'));
  assert.ok(codes(start, 'encapsulation').includes('POSSIBLE_DUPLICATE'));
  assert.ok(codes(start, 'interface').includes('ORPHAN'));
  assert.ok(codes(run(start, { type: 'setTopic', id: 'class', topic: '' }), 'class').includes('NO_TOPIC'));
  assert.deepEqual(conceptIssues(start, concept(start, 'oop')).filter((i) => i.severity === 'blocker'), []);
});

test('a loop of "learn first" relations stops publishing; other kinds may loop', () => {
  assert.equal(prerequisiteCycle(start), null);
  const loop = run(start, { type: 'addRelation', relationId: 'x', from: 'class', to: 'inheritance', relationType: 'DEPENDS_ON' });
  assert.deepEqual(prerequisiteCycle(loop), ['Kế thừa', 'Lớp', 'Kế thừa']);
  assert.ok(draftIssues(loop).some((i) => i.code === 'CYCLE' && i.severity === 'blocker'));
  const harmless = run(start, { type: 'addRelation', relationId: 'y', from: 'class', to: 'inheritance', relationType: 'USES' });
  assert.equal(prerequisiteCycle(harmless), null);
  assert.equal(blockersOf(draftIssues(harmless)).filter((i) => i.code === 'CYCLE').length, 0);
});

test('relations: seven kinds, a reversal that cannot duplicate, and no self relation', () => {
  const kinds = RELATION_TYPES.reduce((draft, kind, at) => run(draft,
    { type: 'addRelation', relationId: `k${at}`, from: 'interface', to: 'class', relationType: kind }), start);
  assert.equal(kinds.relations.length, 4 + 7);
  assert.equal(run(start, { type: 'addRelation', relationId: 's', from: 'class', to: 'class', relationType: 'USES' }).relations.length, 4);
  const turned = run(start, { type: 'reverse', relationId: 'r3' });
  assert.deepEqual([turned.relations[2].from, turned.relations[2].to], ['polymorphism', 'inheritance']);
  const twice = run(start, { type: 'addRelation', relationId: 'again', from: 'polymorphism', to: 'inheritance', relationType: 'REQUIRES' }, { type: 'reverse', relationId: 'r3' });
  assert.equal(twice.relations.filter((r) => r.from === 'polymorphism' && r.to === 'inheritance').length, 1);
  const saved = toGraph(run(start, { type: 'retype', relationId: 'r1', relationType: 'APPLIES_TO' }), MOCK_GRAPH) as { knowledge_relations: { id: string; kind: string }[] };
  assert.equal(saved.knowledge_relations.find((r) => r.id === 'r1')!.kind, 'APPLIES_TO');
});

test('an item moves to another concept without leaving a loose process behind', () => {
  const moved = run(start, { type: 'moveItem', from: 'class', itemId: 'class-exercise', to: 'polymorphism' });
  assert.ok(!concept(moved, 'class').items.some((i) => i.id === 'class-exercise'));
  const arrived = item(moved, 'polymorphism', 'class-exercise');
  assert.equal(arrived.link, undefined);
  assert.equal(arrived.steps.length, 2);
  assert.equal(concept(moved, 'class').status, 'pending');
  assert.equal(run(moved, { type: 'moveItem', from: 'class', itemId: 'gone', to: 'oop' }), moved);
});

test('approving: all passes what can pass, publishing needs everything approved and no blocker', () => {
  const broken = run(start, { type: 'rename', id: 'interface', name: '' });
  const blocked = blockedConcepts(broken);
  assert.deepEqual(blocked, new Set(['interface']));
  const all = run(broken, { type: 'approveAll', skip: blocked });
  assert.equal(concept(all, 'interface').status, 'pending');
  assert.equal(concept(all, 'oop').status, 'approved');
  assert.equal(canPublish(all), false);
  const fixed = run(all, { type: 'rename', id: 'interface', name: 'Giao diện' }, { type: 'status', id: 'interface', status: 'approved' });
  assert.equal(progressOf(fixed).isComplete, true);
  assert.equal(canPublish(fixed), true);
  assert.equal(canPublish(run(fixed, { type: 'addRelation', relationId: 'c1', from: 'class', to: 'inheritance', relationType: 'REQUIRES' })), false);
  assert.equal(nextPending(start, 'polymorphism'), 'interface');
  assert.equal(nextPending(start, 'interface'), 'procedural');
});

test('the graph puts a concept right of what it requires, even with a cycle', () => {
  const { positions } = graphLayout(start);
  assert.ok(positions.get('inheritance')!.x > positions.get('class')!.x);
  const cycle = run(start, { type: 'addRelation', relationId: 'z', from: 'class', to: 'inheritance', relationType: 'REQUIRES' });
  assert.equal(graphLayout(cycle).positions.size, start.concepts.length);
});

test('both languages have words for everything the screen can say', () => {
  const issueCodes: IssueCode[] = ['NAME_EMPTY', 'NAME_DUPLICATE', 'EMPTY_CONCEPT', 'FIELD_REQUIRED', 'STEP_REQUIRED', 'LINK_BROKEN',
    'NO_DEFINITION', 'PROCESS_WITHOUT_STEPS', 'POSSIBLE_DUPLICATE', 'NO_TOPIC', 'ORPHAN', 'EMPTY_GRAPH', 'CYCLE', 'RELATION_BROKEN'];
  for (const messages of [vi, en]) {
    const words = messages.materialsHub.reviewPreview as unknown as Record<string, Record<string, unknown>>;
    assert.deepEqual(Object.keys(words.relation), [...RELATION_TYPES]);
    assert.deepEqual(Object.keys(words.kind), [...ITEM_KINDS]);
    assert.deepEqual(Object.keys(words.issue).sort(), [...issueCodes].sort());
    for (const kind of ITEM_KINDS) {
      assert.deepEqual(Object.keys(words.fields[kind] as object), ITEM_FIELDS[kind].map((f) => f.key), kind);
    }
    for (const kind of ['process', 'exercise'] as const) {
      assert.deepEqual(Object.keys(words.fields[`${kind}Step`] as object), STEP_FIELDS[kind]!.map((f) => f.key), kind);
      assert.ok((words.steps as Record<string, string>)[kind] && (words.addStep as Record<string, string>)[kind]);
    }
  }
  assert.deepEqual(splitLines(' a \n\n b '), ['a', 'b']);
});

test('claim quotes are read from a draft source and junk is ignored', () => {
  const quotes = claimQuotes({ claims: [{ claim_id: 'c1', quote: 'Một câu.' }, { claim_id: 'c2' }, null, { quote: 'no id' }] });
  assert.deepEqual(quotes, { c1: 'Một câu.' });
  assert.deepEqual(claimQuotes(undefined), {});
  assert.deepEqual(claimQuotes({ claims: 'x' }), {});
});

// The real save: the screen writes text, the autosave parses it, then turns relations into the stored shape.
const asSaved = (draft: ReturnType<typeof mockDraft>) =>
  toStoredGraph(parseGraphText(JSON.stringify(toGraph(draft, MOCK_GRAPH)))!, () => 'generated-id') as {
    entities: { id: string; name: string }[];
    knowledge_relations: { id: string; source_id: string; target_id: string; kind: string }[];
  };

test('an untouched draft is saved exactly as the server sent it', () => {
  assert.deepEqual(asSaved(mockDraft()), MOCK_GRAPH);
});

test('an edited draft survives the autosave conversion with every relation pointing at a concept', () => {
  let draft = mockDraft();
  const [first, second] = draft.concepts;
  draft = reviewReducer(draft, { type: 'addConcept', id: 'new-1', name: 'Khái niệm mới', topic: first.topic });
  draft = reviewReducer(draft, { type: 'addRelation', relationId: 'rel-new', from: 'new-1', to: first.id, relationType: 'APPLIES_TO' });
  draft = reviewReducer(draft, { type: 'rename', id: second.id, name: `${second.name} (sửa)` });
  draft = reviewReducer(draft, { type: 'reverse', relationId: draft.relations[0].id });

  const saved = asSaved(draft);
  const ids = new Set(saved.entities.map((entity) => entity.id));
  assert.ok(ids.has('new-1'));
  assert.ok(saved.entities.some((entity) => entity.name.endsWith('(sửa)')));
  for (const relation of saved.knowledge_relations) {
    assert.ok(ids.has(relation.source_id) && ids.has(relation.target_id), relation.id);
    assert.ok((RELATION_TYPES as readonly string[]).includes(relation.kind), relation.kind);
  }
  assert.ok(saved.knowledge_relations.some((relation) => relation.id === 'rel-new' && relation.kind === 'APPLIES_TO'));
});
