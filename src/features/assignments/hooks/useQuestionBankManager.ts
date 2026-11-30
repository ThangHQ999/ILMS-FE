'use client';

import { useCurrentUser } from '@/features/auth';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { ApiError } from '@/types/common';
import {
  getQuestionsPage,
  getQuestionDetail,
  createBankQuestion,
  batchCreateQuestions,
  importQuestionsFile,
  generateQuestionsAi,
  updateBankQuestion,
  deleteBankQuestion,
  getQuestionConcepts,
  getTeacherClassesForBank,
  getClassCoursesForBank,
  getManageableCoursesForBank,
  getClassTargetAssessments,
  pushQuestionsToTargetAssessment,
} from '../services/question-bank.service';
import type { QuestionRequestDTO } from '../schemas/quiz.schema';
import type {
  AiGenerateQuestionsFormValues,
  QuestionBankFilterParams,
} from '../schemas/question-bank.schema';

export const questionBankKeys = {
  all: ['question-bank'] as const,
  lists: () => [...questionBankKeys.all, 'list'] as const,
  list: (filters: QuestionBankFilterParams) => [...questionBankKeys.lists(), filters] as const,
  details: () => [...questionBankKeys.all, 'detail'] as const,
  detail: (id: string) => [...questionBankKeys.details(), id] as const,
  concepts: (keyword?: string) => [...questionBankKeys.all, 'concepts', keyword ?? ''] as const,
  classes: () => [...questionBankKeys.all, 'classes'] as const,
  courses: (classId: string) => [...questionBankKeys.all, 'courses', classId] as const,
  assessments: (classId: string) => [...questionBankKeys.all, 'assessments', classId] as const,
};

/** Shows the concept-limit message for its error code, otherwise the given fallback. */
function useSaveErrorToast() {
  const t = useTranslations('mastery.conceptPicker');
  return (error: unknown, fallback: string) => {
    const isLimit = error instanceof ApiError && error.errorCode === 'CONCEPT_LIMIT_EXCEEDED';
    toast.error(isLimit ? t('limitError') : fallback);
  };
}

export function useQuestionBankList(filters: QuestionBankFilterParams) {
  return useQuery({
    queryKey: questionBankKeys.list(filters),
    queryFn: () => getQuestionsPage(filters),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useQuestionDetailQuery(id: string | null) {
  return useQuery({
    queryKey: questionBankKeys.detail(id ?? ''),
    queryFn: () => getQuestionDetail(id ?? ''),
    enabled: Boolean(id),
    staleTime: 60_000,
  });
}

export function useQuestionConcepts(keyword?: string) {
  return useQuery({
    queryKey: questionBankKeys.concepts(keyword),
    queryFn: () => getQuestionConcepts({ keyword }),
    staleTime: 60_000,
  });
}

export function useTeacherBankClasses() {
  return useQuery({
    queryKey: questionBankKeys.classes(),
    queryFn: getTeacherClassesForBank,
    staleTime: 60_000,
  });
}

/** Courses of the chosen class; without a class, every course the caller manages. */
export function useClassCoursesForBank(classId: string) {
  const hasClass = Boolean(classId && classId !== 'ALL');
  const { data: user } = useCurrentUser();
  const userId = user?.id ? String(user.id) : '';
  const isAdmin = String(user?.roleName ?? '').toUpperCase().includes('ADMIN');
  return useQuery({
    queryKey: questionBankKeys.courses(hasClass ? classId : `manageable:${userId}`),
    queryFn: () => (hasClass ? getClassCoursesForBank(classId) : getManageableCoursesForBank(userId, isAdmin)),
    enabled: hasClass || Boolean(userId),
    staleTime: 60_000,
  });
}

export function useClassTargetAssessments(classId: string) {
  return useQuery({
    queryKey: questionBankKeys.assessments(classId),
    queryFn: () => getClassTargetAssessments(classId),
    enabled: Boolean(classId && classId !== 'ALL'),
    staleTime: 30_000,
  });
}

export function useCreateBankQuestion() {
  const queryClient = useQueryClient();
  const showSaveError = useSaveErrorToast();
  return useMutation({
    mutationFn: (
      payload: QuestionRequestDTO & { courseId?: string; classId?: string; tags?: string[] }
    ) => createBankQuestion(payload),
    onSuccess: () => {
      toast.success('Đã thêm câu hỏi mới vào ngân hàng');
      queryClient.invalidateQueries({ queryKey: questionBankKeys.lists() });
    },
    onError: (error) => {
      showSaveError(error, 'Không thể tạo câu hỏi. Vui lòng kiểm tra lại dữ liệu.');
    },
  });
}

export function useUpdateBankQuestion() {
  const queryClient = useQueryClient();
  const showSaveError = useSaveErrorToast();
  return useMutation({
    mutationFn: (params: {
      id: string;
      payload: QuestionRequestDTO & { courseId?: string; classId?: string; tags?: string[] };
    }) => updateBankQuestion(params.id, params.payload),
    onSuccess: (_data, vars) => {
      toast.success('Đã cập nhật câu hỏi');
      queryClient.invalidateQueries({ queryKey: questionBankKeys.lists() });
      queryClient.invalidateQueries({ queryKey: questionBankKeys.detail(vars.id) });
    },
    onError: (error) => {
      showSaveError(error, 'Không thể cập nhật câu hỏi.');
    },
  });
}

export function useDeleteBankQuestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteBankQuestion(id),
    onSuccess: () => {
      toast.success('Đã xóa câu hỏi khỏi ngân hàng');
      queryClient.invalidateQueries({ queryKey: questionBankKeys.lists() });
    },
    onError: () => {
      toast.error('Không thể xóa câu hỏi.');
    },
  });
}

export function useBatchDeleteBankQuestions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(ids.map((id) => deleteBankQuestion(id)));
    },
    onSuccess: (_d, ids) => {
      toast.success(`Đã xóa ${ids.length} câu hỏi khỏi ngân hàng`);
      queryClient.invalidateQueries({ queryKey: questionBankKeys.lists() });
    },
    onError: () => {
      toast.error('Một số câu hỏi chưa thể xóa. Vui lòng thử lại.');
    },
  });
}

export function useBatchCreateQuestions() {
  const queryClient = useQueryClient();
  const showSaveError = useSaveErrorToast();
  return useMutation({
    mutationFn: batchCreateQuestions,
    onSuccess: (created) => {
      toast.success(`Đã lưu ${created.length} câu hỏi vào ngân hàng`);
      queryClient.invalidateQueries({ queryKey: questionBankKeys.lists() });
    },
    onError: (error) => {
      showSaveError(error, 'Không thể lưu hàng loạt câu hỏi.');
    },
  });
}

export function useImportQuestionsFile() {
  const queryClient = useQueryClient();
  const showSaveError = useSaveErrorToast();
  return useMutation({
    mutationFn: importQuestionsFile,
    onSuccess: (res) => {
      toast.success(`Đã nhập ${res.savedCount} câu hỏi từ tệp`);
      queryClient.invalidateQueries({ queryKey: questionBankKeys.lists() });
    },
    onError: (error) => {
      showSaveError(error, 'Nhập tệp thất bại. Kiểm tra định dạng .docx, .xlsx, .csv hoặc .json.');
    },
  });
}

export function useGenerateQuestionsAi() {
  return useMutation({
    mutationFn: (payload: AiGenerateQuestionsFormValues) => generateQuestionsAi(payload),
    onError: () => {
      toast.error('AI chưa thể sinh câu hỏi lúc này. Vui lòng thử lại.');
    },
  });
}

export function usePushToAssessment() {
  return useMutation({
    mutationFn: pushQuestionsToTargetAssessment,
    onSuccess: (_d, vars) => {
      const label = vars.kind === 'QUIZ' ? 'Quiz' : 'Bài kiểm tra';
      toast.success(`Đã thêm ${vars.questionIds.length} câu hỏi vào ${label}`);
    },
    // The backend's reason (published, started, duplicate) tells the user what to do next.
    onError: (error) => {
      toast.error(error.message || 'Không thể đưa câu hỏi vào đề. Vui lòng thử lại.');
    },
  });
}
