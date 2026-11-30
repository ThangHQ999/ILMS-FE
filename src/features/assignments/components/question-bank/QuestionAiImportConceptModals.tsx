'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import type {
  BankCourseOption,
  BankQuestionItem,
} from '../../schemas/question-bank.schema';
import {
  useBatchCreateQuestions,
  useGenerateQuestionsAi,
  useImportQuestionsFile,
} from '../../hooks/useQuestionBankManager';
import { useCourseConceptCatalog, useCourseScopedConcepts } from '../../hooks/useConceptCatalog';
import { resolveDraftConcepts } from '../../utils/concept-mapping';
import { ConceptPicker } from './ConceptPicker';

/* ============================================================================
 * 1. AI RAG Question Generator Modal (POST /questions/generate-ai + /batch)
 * ==========================================================================*/
interface AiGenerateModalProps {
  isOpen: boolean;
  courses: BankCourseOption[];
  defaultCourseId?: string;
  defaultClassId?: string;
  onClose: () => void;
}

export function AiGenerateQuestionsModal({
  isOpen,
  courses,
  defaultCourseId,
  defaultClassId,
  onClose,
}: AiGenerateModalProps) {
  const [prompt, setPrompt] = useState('');
  const [questionType, setQuestionType] = useState<
    'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ESSAY'
  >('SINGLE_CHOICE');
  const [difficultyLevel, setDifficultyLevel] = useState<'EASY' | 'MEDIUM' | 'HARD'>('MEDIUM');
  const [count, setCount] = useState(5);
  const [courseId, setCourseId] = useState(defaultCourseId && defaultCourseId !== 'ALL' ? defaultCourseId : '');
  const [drafts, setDrafts] = useState<BankQuestionItem[]>([]);
  const [selectedConcepts, setSelectedConcepts] = useCourseScopedConcepts(courseId);
  // A class only scopes the catalog of its own courses.
  const catalogClassId = courses.some((c) => c.id === courseId) ? defaultClassId : undefined;
  const catalog = useCourseConceptCatalog(courseId, catalogClassId);
  const tConcept = useTranslations('mastery.conceptPicker');
  const draftTags = (draft: BankQuestionItem) =>
    courseId ? resolveDraftConcepts(draft.concepts, selectedConcepts, catalog.data ?? []) : [];

  const generateMutation = useGenerateQuestionsAi();
  const batchSaveMutation = useBatchCreateQuestions();

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (prompt.trim().length < 3) return;
    const res = await generateMutation.mutateAsync({
      prompt: prompt.trim(),
      questionType,
      difficultyLevel,
      bloomLevel: 'UNDERSTAND',
      count,
      courseId,
      classId: defaultClassId && defaultClassId !== 'ALL' ? defaultClassId : '',
      // The generation request takes canonical codes; saved questions send `concepts`.
      conceptIds: selectedConcepts.map((item) => item.conceptId),
    });
    setDrafts(res);
  };

  const handleSaveAll = async () => {
    if (drafts.length === 0) return;
    await batchSaveMutation.mutateAsync(
      drafts.map((d) => ({
        ...(draftTags(d).length > 0 ? { concepts: draftTags(d) } : {}),
        content: d.content,
        questionType: d.questionType,
        difficultyLevel: d.difficultyLevel,
        bloomLevel: d.bloomLevel ?? 'UNDERSTAND',
        explanation: d.explanation ?? '',
        answers: d.answers.map((a) => ({
          content: a.content,
          isCorrect: Boolean(a.isCorrect),
        })),
        ...(courseId ? { courseId } : {}),
      }))
    );
    setDrafts([]);
    setPrompt('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#1E1F20] p-6 shadow-xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[24px] text-[#0B57D0] dark:text-[#A8C7FA]">
              auto_awesome
            </span>
            <div>
              <h2 className="text-lg font-medium text-[#1F1F1F] dark:text-[#E3E3E3]">
                AI Sinh câu hỏi từ Học liệu & Khái niệm
              </h2>
              <p className="text-xs text-[#444746] dark:text-[#C4C7C5]">
                Sinh câu hỏi nháp và kiểm duyệt trước khi lưu vào ngân hàng
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#444746] dark:text-[#C4C7C5] hover:bg-[#F0F4F9] dark:hover:bg-[#282A2C]"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="space-y-3">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            placeholder="Mô tả chủ đề cần sinh câu hỏi (VD: Thuật toán Dijkstra, định tuyến OSPF...)"
            className="w-full rounded-2xl bg-[#F0F4F9] dark:bg-[#282A2C] p-3.5 text-sm text-[#1F1F1F] dark:text-[#E3E3E3] focus:outline-none"
          />

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={questionType}
              onChange={(e) =>
                setQuestionType(e.target.value as typeof questionType)
              }
              className="rounded-2xl bg-[#F0F4F9] dark:bg-[#282A2C] px-3 py-2 text-sm text-[#1F1F1F] dark:text-[#E3E3E3]"
            >
              <option value="SINGLE_CHOICE">1 đáp án</option>
              <option value="MULTIPLE_CHOICE">Nhiều đáp án</option>
              <option value="TRUE_FALSE">Đúng / Sai</option>
              <option value="ESSAY">Tự luận</option>
            </select>

            <select
              value={difficultyLevel}
              onChange={(e) => setDifficultyLevel(e.target.value as typeof difficultyLevel)}
              className="rounded-2xl bg-[#F0F4F9] dark:bg-[#282A2C] px-3 py-2 text-sm text-[#1F1F1F] dark:text-[#E3E3E3]"
            >
              <option value="EASY">Dễ</option>
              <option value="MEDIUM">Trung bình</option>
              <option value="HARD">Khó</option>
            </select>

            <input
              type="number"
              min={1}
              max={20}
              value={count}
              onChange={(e) => setCount(Math.min(20, Math.max(1, Number(e.target.value) || 5)))}
              className="rounded-2xl bg-[#F0F4F9] dark:bg-[#282A2C] px-3 py-2 text-sm text-[#1F1F1F] dark:text-[#E3E3E3]"
              placeholder="Số câu"
            />

            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="rounded-2xl bg-[#F0F4F9] dark:bg-[#282A2C] px-3 py-2 text-sm text-[#1F1F1F] dark:text-[#E3E3E3]"
            >
              <option value="">Tất cả môn</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <ConceptPicker
            courseId={courseId}
            classId={catalogClassId}
            selected={selectedConcepts}
            onChange={setSelectedConcepts}
          />

          <div className="flex justify-end">
            <button
              type="button"
              disabled={prompt.trim().length < 3 || generateMutation.isPending}
              onClick={handleGenerate}
              className="inline-flex items-center gap-2 rounded-full bg-[#D3E3FD] dark:bg-[#004A77] px-5 py-2.5 text-sm font-medium text-[#041E49] dark:text-[#C2E7FF] disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
              {generateMutation.isPending ? 'AI đang sinh câu hỏi...' : 'Sinh câu hỏi nháp'}
            </button>
          </div>
        </div>

        {drafts.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-[#1F1F1F] dark:text-[#E3E3E3]">
                Kết quả AI ({drafts.length} câu)
              </h3>
              <button
                type="button"
                // Saving before the catalog arrives would silently drop the tags.
                disabled={batchSaveMutation.isPending || catalog.isFetching}
                onClick={handleSaveAll}
                className="rounded-full bg-[#0B57D0] dark:bg-[#A8C7FA] px-5 py-2 text-sm font-medium text-white dark:text-[#062E6F]"
              >
                {batchSaveMutation.isPending ? 'Đang lưu...' : 'Lưu tất cả vào ngân hàng'}
              </button>
            </div>
            <div className="space-y-2.5 max-h-64 overflow-y-auto">
              {drafts.map((q, idx) => (
                <div
                  key={q.id || idx}
                  className="rounded-2xl bg-[#F0F4F9] dark:bg-[#282A2C] p-3.5 text-sm space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-[#1F1F1F] dark:text-[#E3E3E3]">
                      {idx + 1}. {q.content}
                    </p>
                    <button
                      type="button"
                      onClick={() => setDrafts((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-xs text-[#B3261E] dark:text-[#F2B8B5]"
                    >
                      Bỏ
                    </button>
                  </div>
                  {q.answers.length > 0 && (
                    <p className="text-xs text-[#444746] dark:text-[#C4C7C5]">
                      Đáp án đúng:{' '}
                      {q.answers
                        .filter((a) => a.isCorrect)
                        .map((a) => a.content)
                        .join('; ') || 'Chưa đánh dấu'}
                    </p>
                  )}
                  <p className="text-xs text-[#444746] dark:text-[#C4C7C5]">
                    {draftTags(q).length > 0
                      ? tConcept('draftTags', { names: draftTags(q).map((item) => item.name).join(', ') })
                      : tConcept('draftUntagged')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. Import File Modal (POST /questions/import)
 * ==========================================================================*/
interface ImportQuestionsModalProps {
  isOpen: boolean;
  courses: BankCourseOption[];
  defaultCourseId?: string;
  onClose: () => void;
}

export function ImportQuestionsModal({
  isOpen,
  courses,
  defaultCourseId,
  onClose,
}: ImportQuestionsModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [courseId, setCourseId] = useState(defaultCourseId && defaultCourseId !== 'ALL' ? defaultCourseId : '');
  const importMutation = useImportQuestionsFile();

  if (!isOpen) return null;

  const handleImport = async () => {
    if (!file) return;
    await importMutation.mutateAsync({
      file,
      courseId: courseId || undefined,
      saveToBank: true,
    });
    setFile(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#1E1F20] p-6 shadow-xl space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-medium text-[#1F1F1F] dark:text-[#E3E3E3]">
              Nhập câu hỏi từ tệp
            </h2>
            <p className="text-xs text-[#444746] dark:text-[#C4C7C5]">
              Hỗ trợ định dạng .docx, .xlsx, .csv, .json, .txt
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#444746] dark:text-[#C4C7C5] hover:bg-[#F0F4F9] dark:hover:bg-[#282A2C]"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="space-y-4">
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="w-full rounded-2xl bg-[#F0F4F9] dark:bg-[#282A2C] px-3.5 py-2.5 text-sm text-[#1F1F1F] dark:text-[#E3E3E3]"
          >
            <option value="">Không gắn môn cụ thể</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          <label className="flex flex-col items-center justify-center gap-2 rounded-3xl bg-[#F0F4F9] dark:bg-[#282A2C] p-8 text-center cursor-pointer hover:bg-[#E9EEF6] dark:hover:bg-[#333537] transition-colors">
            <span className="material-symbols-outlined text-[32px] text-[#0B57D0] dark:text-[#A8C7FA]">
              upload_file
            </span>
            <span className="text-sm font-medium text-[#1F1F1F] dark:text-[#E3E3E3]">
              {file ? file.name : 'Chọn tệp câu hỏi để tải lên'}
            </span>
            <input
              type="file"
              accept=".docx,.xlsx,.csv,.json,.txt"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-5 py-2.5 text-sm font-medium text-[#444746] dark:text-[#C4C7C5]"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={!file || importMutation.isPending}
            onClick={handleImport}
            className="rounded-full bg-[#0B57D0] dark:bg-[#A8C7FA] px-6 py-2.5 text-sm font-medium text-white dark:text-[#062E6F] disabled:opacity-50"
          >
            {importMutation.isPending ? 'Đang nhập...' : 'Tải lên & Lưu'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. Course concept catalog (read only)
 * ==========================================================================*/
interface ConceptManagerModalProps {
  isOpen: boolean;
  courses: BankCourseOption[];
  defaultCourseId?: string;
  defaultClassId?: string;
  onClose: () => void;
}

export function ConceptManagerModal({
  isOpen,
  courses,
  defaultCourseId,
  defaultClassId,
  onClose,
}: ConceptManagerModalProps) {
  const t = useTranslations('mastery.conceptPicker');
  const [chosenCourseId, setChosenCourseId] = useState('');
  const courseId =
    chosenCourseId || (defaultCourseId && defaultCourseId !== 'ALL' ? defaultCourseId : '');
  const catalog = useCourseConceptCatalog(
    isOpen ? courseId : '',
    courses.some((c) => c.id === courseId) ? defaultClassId : undefined
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('managerTitle')}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
        }}
        className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-3xl bg-surface p-6 text-foreground shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-medium">{t('managerTitle')}</h2>
          <button type="button" autoFocus onClick={onClose} aria-label={t('close')} className="rounded-full p-2 hover:bg-surface-hover">
            <span aria-hidden="true" className="material-symbols-outlined">close</span>
          </button>
        </div>
        <p className="text-sm text-muted-foreground">{t('managerDescription')}</p>
        <select
          value={courseId}
          onChange={(e) => setChosenCourseId(e.target.value)}
          aria-label={t('pickCourse')}
          className="w-full rounded-full bg-background px-4 py-2 text-sm"
        >
          <option value="">{t('pickCourse')}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code ? `${c.code} · ${c.title}` : c.title}
            </option>
          ))}
        </select>
        {!courseId ? null : catalog.isPending ? (
          <p role="status" className="text-sm">{t('loading')}</p>
        ) : catalog.isError ? (
          <p role="alert" className="text-sm">
            {t('loadError')}{' '}
            <button type="button" className="font-semibold underline" onClick={() => void catalog.refetch()}>
              {t('retry')}
            </button>
          </p>
        ) : catalog.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('empty')}</p>
        ) : (
          <ul className="space-y-1">
            {catalog.data.map((concept) => (
              <li key={concept.canonicalCode} className="rounded-2xl bg-background px-4 py-2 text-sm">
                {concept.label}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
