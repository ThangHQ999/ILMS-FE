import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT_DIR = path.resolve(__dirname, '../../../..');
const VIETNAMESE_ACCENTED_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

function readNamespace(locale: 'vi' | 'en'): Map<string, string> {
  const file = path.join(ROOT_DIR, `src/messages/${locale}.json`);
  const messages = JSON.parse(fs.readFileSync(file, 'utf8')) as { mastery?: unknown };
  assert.ok(messages.mastery, `${locale}.json must define the "mastery" namespace`);
  const leaves = new Map<string, string>();
  const walk = (node: unknown, prefix: string): void => {
    if (typeof node === 'string') {
      leaves.set(prefix, node);
      return;
    }
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      walk(value, prefix ? `${prefix}.${key}` : key);
    }
  };
  walk(messages.mastery, '');
  return leaves;
}

/** Argument names, including ICU forms such as `{count, plural, …}`. */
function placeholders(text: string): string[] {
  return [...new Set([...text.matchAll(/\{(\w+)(?=[,}])/g)].map((match) => match[1]))].sort();
}

test('mastery namespace is key-symmetric in vi and en with matching placeholders', () => {
  const vi = readNamespace('vi');
  const en = readNamespace('en');
  assert.deepEqual([...vi.keys()].sort(), [...en.keys()].sort());
  for (const [key, viText] of vi) {
    const enText = en.get(key) ?? '';
    assert.ok(viText.trim() && enText.trim(), `mastery.${key} must not be empty`);
    assert.deepEqual(placeholders(viText), placeholders(enText), `placeholders of mastery.${key}`);
  }
});

function listSources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : listSources(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

test('every literal mastery translation key used in source exists', () => {
  const keys = readNamespace('en');
  const questionBank = 'src/features/assignments/components/question-bank';
  const files = [
    ...listSources(path.join(ROOT_DIR, 'src/features/mastery')),
    ...listSources(path.join(ROOT_DIR, questionBank)),
    ...listSources(path.join(ROOT_DIR, 'src/features/assignments/components/coverage')),
    path.join(ROOT_DIR, 'src/features/assignments/hooks/useCoverageGate.tsx'),
    path.join(ROOT_DIR, 'src/features/assignments/hooks/useQuestionBankManager.ts'),
    path.join(ROOT_DIR, 'src/app/competency/error.tsx'),
    path.join(ROOT_DIR, 'src/features/classes/components/detail/ClassDetailBanner.tsx'),
  ];
  const missing: string[] = [];
  let checked = 0;

  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8');
    const translators = source.matchAll(/const (\w+) = useTranslations\('mastery(?:\.([\w.]+))?'\)/g);
    for (const [, name, scope] of translators) {
      for (const [, key] of source.matchAll(new RegExp(`\\b${name}\\(\\s*'([\\w.]+)'`, 'g'))) {
        const full = scope ? `${scope}.${key}` : key;
        checked += 1;
        if (!keys.has(full)) missing.push(`${path.basename(file)}: mastery.${full}`);
      }
    }
  }

  assert.deepEqual(missing, []);
  assert.ok(checked > 80, `expected the scan to find the key usages, found ${checked}`);
});

test('mastery feature and concept picker contain no hardcoded Vietnamese', () => {
  const files = [
    ...listSources(path.join(ROOT_DIR, 'src/features/mastery')),
    path.join(ROOT_DIR, 'src/features/assignments/components/question-bank/ConceptPicker.tsx'),
  ];
  const violations = files.filter((file) =>
    VIETNAMESE_ACCENTED_REGEX.test(fs.readFileSync(file, 'utf8'))
  );
  assert.deepEqual(violations, []);
});

test('the shared quiz player has its strings in both locales', () => {
  const read = (locale: string) =>
    JSON.parse(fs.readFileSync(path.join(ROOT_DIR, `src/messages/${locale}.json`), 'utf8')) as {
      quizPlayer: Record<string, string>;
    };
  const keys = Object.keys(read('en').quizPlayer).sort();
  assert.deepEqual(Object.keys(read('vi').quizPlayer).sort(), keys);
  const player = fs.readFileSync(path.join(ROOT_DIR, 'src/components/shared/AzotaInProgressPlayer.tsx'), 'utf8');
  for (const [, key] of player.matchAll(/tPlayer\('(\w+)'/g)) assert.ok(keys.includes(key), key);
  assert.ok(!VIETNAMESE_ACCENTED_REGEX.test(player.replace(/\{\/\*[\s\S]*?\*\/\}/g, '')));
});
