/**
 * Frequent questions about the website are answered from prepared texts (`common.siteHelp.faq.<id>`), so
 * they cost no model call. A typed question is only matched when it is plainly one of them; anything else
 * goes to the assistant.
 */

export const FAQ_IDS = [
  'features', 'courseDesign', 'createClass', 'inviteStudents', 'joinClass', 'createCourse', 'editCourse',
  'addLesson', 'uploadMaterial', 'lessonConcepts', 'prerequisites', 'questions', 'clo', 'grades',
  'attendance', 'studyConcept', 'learningPath', 'practice',
] as const;

export type FaqId = (typeof FAQ_IDS)[number];

/** Longer questions usually ask for something the prepared text does not say. */
const MAX_WORDS = 16;
/** Asking for a particular thing needs the live data only the assistant has. */
const NEEDS_ASSISTANT = ['link', 'duong dan', 'khai niem nao', 'bai nao', 'mon nao', 'lop nao', 'khong duoc', 'loi', 'error', 'tai sao', 'why', 'xoa', 'delete', 'remove'];

// The words of a pattern must appear in that order, close together; Vietnamese without accents, then English.
const PATTERNS: Record<FaqId, string[]> = {
  features: ['web lam duoc gi', 'web co chuc nang gi', 'trang web co nhung chuc nang', 'what can website do', 'what can this site do'],
  courseDesign: ['quy trinh thiet ke', 'nen thiet ke mon', 'thiet ke mon hoc', 'design course process', 'process design course', 'how design course', 'design course'],
  createClass: ['tao lop hoc', 'tao lop moi', 'create class', 'new class'],
  inviteStudents: ['moi hoc sinh', 'moi sinh vien', 'moi thanh vien', 'them hoc sinh vao lop', 'ma moi lop', 'invite students', 'invite code'],
  joinClass: ['tham gia lop', 'vao lop bang ma', 'join class'],
  createCourse: ['tao mon hoc', 'them mon hoc', 'them mon vao lop', 'create course', 'add course', 'create subject'],
  editCourse: ['sua mon hoc', 'doi ten mon', 'doi anh mon', 'edit course', 'rename course'],
  addLesson: ['them bai hoc', 'tao bai hoc', 'them chuong', 'tao chuong', 'add lesson', 'add chapter', 'add lessons', 'add chapters', 'create lesson'],
  uploadMaterial: ['tai tai lieu', 'tai giao trinh', 'tao do thi tri thuc', 'upload material', 'create knowledge graph'],
  lessonConcepts: ['gan khai niem vao bai', 'attach concepts lesson', 'gan khai niem bai hoc', 'link concepts lesson', 'add concepts lesson'],
  prerequisites: ['thu tu hoc truoc', 'quan he tien quyet', 'them tien quyet', 'can hoc truoc', 'quan he hoc truoc', 'add prerequisite'],
  questions: ['tao cau hoi', 'them cau hoi', 'ngan hang cau hoi', 'cho phep luyen tap', 'create question', 'question bank', 'allow practice'],
  clo: ['khai bao chuan dau ra', 'tao clo', 'them clo', 'chuan dau ra', 'create clo', 'learning outcomes'],
  grades: ['xem diem', 'bang diem', 'view grades', 'gradebook'],
  attendance: ['diem danh', 'take attendance'],
  studyConcept: ['hoc mot khai niem', 'hoc kien thuc nay', 'study concept'],
  learningPath: ['xem lo trinh hoc toi', 'lo trinh hoc toi', 'xem lo trinh hoc', 'lo trinh hoc', 'xem lo trinh', 'learning path'],
  practice: ['yeu cho nao', 'luyen tap o dau', 'lam bai luyen tap', 'where practice', 'weak concepts', 'weak spots'],
};

export function normalizeQuestion(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Words allowed between two words of a pattern, as in "tạo một lớp" or "how do I design". */
const MAX_GAP = 2;

function containsPhrase(words: string[], pattern: string[]): boolean {
  const follows = (from: number, next: number): boolean =>
    next === pattern.length ||
    words.slice(from, from + MAX_GAP + 1).some((word, offset) => word === pattern[next] && follows(from + offset + 1, next + 1));
  return words.some((word, index) => word === pattern[0] && follows(index + 1, 1));
}

/** The prepared answer that fits, or null when the assistant should be asked. */
export function matchFaq(message: string): FaqId | null {
  const text = normalizeQuestion(message);
  const words = text.split(' ');
  if (!text || words.length > MAX_WORDS) return null;
  if (NEEDS_ASSISTANT.some((phrase) => ` ${text} `.includes(` ${phrase} `))) return null;

  let best: FaqId | null = null;
  let bestSize = 0;
  let isTie = false;
  for (const id of FAQ_IDS) {
    const size = Math.max(
      0,
      ...PATTERNS[id].map((pattern) => pattern.split(' '))
        .filter((pattern) => containsPhrase(words, pattern))
        .map((pattern) => pattern.length),
    );
    if (size > bestSize) {
      best = id;
      bestSize = size;
      isTie = false;
    } else if (size > 0 && size === bestSize) {
      isTie = true;
    }
  }
  return isTie ? null : best;
}
