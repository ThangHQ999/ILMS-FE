/**
 * The data layer writes these fixed Vietnamese sub labels onto nodes. They are translated where they
 * are shown; anything else (a topic name from the course) is content and stays as written.
 */
const KEY_BY_SUBLABEL: Record<string, string> = {
  'Định nghĩa khái niệm': 'subDefinition',
  'Đoạn trích tài liệu gốc': 'subExcerpt',
  'Chủ đề phân nhóm': 'subTopicGroup',
  'Lập luận & Luận cứ': 'subArgument',
  'Thực thể tri thức trung tâm': 'subCentral',
  'Quy trình thực thi': 'process',
  'Bước quy trình': 'kindStep',
  'Bài tập rèn luyện': 'practiceExercise',
  'Bước bài tập': 'subExerciseStep',
  'Ví dụ minh họa': 'example',
  'Thực thể tri thức': 'kindEntity',
};

export function translateSublabel(translate: (key: string) => string, sublabel: string | undefined): string {
  if (!sublabel) return '';
  const key = KEY_BY_SUBLABEL[sublabel];
  return key ? translate(key) : sublabel;
}

const KEY_BY_LEVEL: Record<string, string> = {
  BEGINNER: 'levelBasic',
  INTERMEDIATE: 'levelMedium',
  ADVANCED: 'levelAdvanced',
};

/** Difficulty codes get a name; complexity notes such as O(n) are shown as they are. */
export function translateLevel(translate: (key: string) => string, level: string | undefined): string {
  if (!level) return '';
  const key = KEY_BY_LEVEL[level.toUpperCase()];
  return key ? translate(key) : translateSublabel(translate, level);
}
