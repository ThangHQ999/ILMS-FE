'use client';

import React, { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { CustomSelect } from '@/components/shared';
import { OutcomeAttainmentDashboard } from '@/features/outcomes';
import type {
  GradebookStudent,
  GradebookAiAnalysis,
  ClassCourse,
} from '../../schemas/class-detail.schema';

interface ClassGradebookTabProps {
  students: GradebookStudent[];
  aiAnalysis: GradebookAiAnalysis;
  onSendAiSuggestion: () => void;
  onInterveneClick: (student: GradebookStudent) => void;
  onToast?: (msg: string) => void;
  classId?: string;
  courses?: ClassCourse[];
}

export function ClassGradebookTab({
  students,
  aiAnalysis,
  onSendAiSuggestion,
  onInterveneClick,
  onToast,
  classId,
  courses = [],
}: ClassGradebookTabProps) {
  const t = useTranslations('classes.detail.gradebookTab');

  // Filters & State
  const activeCourseId = useMemo(() => {
    if (courses && courses.length > 0) {
      return courses[0].id;
    }
    return 'cs202';
  }, [courses]);

  const [selectedCourse, setSelectedCourse] = useState('cs202');
  const [evaluationFilter, setEvaluationFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'scores' | 'plo'>('scores');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState('20');
  const [customQuizPlo, setCustomQuizPlo] = useState('plo03');

  // Interactive Modals
  const [isWeightModalOpen, setIsWeightModalOpen] = useState(false);
  const [isCustomQuizModalOpen, setIsCustomQuizModalOpen] = useState(false);
  const [selectedStudentForProfile, setSelectedStudentForProfile] =
    useState<GradebookStudent | null>(null);

  // Weight Configuration State
  const [weights, setWeights] = useState({
    attendance: 10,
    quiz: 15,
    lab: 20,
    midterm: 20,
    final: 35,
  });

  const notify = (msg: string) => {
    if (onToast) {
      onToast(msg);
    } else {
      toast(msg);
    }
  };

  // Filtered students
  const filteredStudents = useMemo(() => {
    let list = [...students];
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.studentCode.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
      );
    }
    return list;
  }, [students, searchTerm]);

  // Checkbox handlers
  const isAllSelected =
    filteredStudents.length > 0 &&
    selectedStudentIds.length === filteredStudents.length;

  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredStudents.map((s) => s.id));
    }
  };

  const handleToggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Export handlers
  const handleExportExcel = () => {
    notify(t('toastExportExcel'));
  };

  const handleExportPdf = () => {
    notify(t('toastExportPdf'));
  };

  const handleAiAutoGrade = () => {
    notify(t('toastAiAutoGrade'));
  };

  const handleApplyAiRecommendation = () => {
    notify(t('toastApplyAiRecommendation'));
  };

  return (
    <div className="space-y-6">
      {/* =========================================================================
          1. BENTO GRID: TOP ANALYTICS & AI EXAM ASSISTANT
          Zero borders, flat MD3 Elevated Cards
          ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Card 1: Điểm trung bình lớp CS-202 */}
        <div className="bg-white dark:bg-[#1E1F20] p-6 rounded-3xl border-none shadow-sm dark:shadow-none flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-[#8E918F]">
              {t('cardAvgTitle')}
            </span>
            <span className="w-8 h-8 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] text-blue-600 dark:text-[#A8C7FA] flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">grade</span>
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-blue-600 dark:text-[#A8C7FA]">
                {aiAnalysis.averageScore || 8.24}
              </span>
              <span className="text-sm font-semibold text-gray-500 dark:text-[#8E918F]">
                / 10.0
              </span>
              <span className="ml-auto inline-flex items-center text-[11px] font-semibold text-blue-700 dark:text-[#A8C7FA] bg-[#D3E3FD]/40 dark:bg-[#A8C7FA]/20 px-2.5 py-0.5 rounded-full border-none">
                {t('cardAvgDelta')}
              </span>
            </div>

            <div className="mt-4 pt-3 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-xs text-gray-600 dark:text-[#C4C7C5]">
              <span>
                {t('cardAvgHighest')} <strong className="text-gray-900 dark:text-[#E3E3E3] font-bold">9.8</strong>
              </span>
              <span>
                {t('cardAvgLowest')} <strong className="text-red-700 dark:text-[#F28B82] font-bold">4.2</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Tỷ lệ đạt chuẩn đầu ra PLO */}
        <div className="bg-white dark:bg-[#1E1F20] p-6 rounded-3xl border-none shadow-sm dark:shadow-none flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-[#8E918F]">
              {t('cardPloTitle')}
            </span>
            <span className="w-8 h-8 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">verified</span>
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-3xl font-extrabold text-gray-900 dark:text-[#E3E3E3]">
                {aiAnalysis.ploPassRate || 88.1}%
              </span>
              <span className="text-xs font-semibold text-gray-500 dark:text-[#8E918F]">
                {t('cardPloStudentCount', {
                  passed: aiAnalysis.ploPassedCount ?? 0,
                  total: aiAnalysis.totalStudents ?? students.length,
                })}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] overflow-hidden">
              <div
                className="h-full bg-[#007BFF] dark:bg-[#A8C7FA] rounded-full transition-all duration-500"
                style={{ width: `${aiAnalysis.ploPassRate || 88.1}%` }}
              />
            </div>

            <p className="text-[12px] text-gray-600 dark:text-[#C4C7C5] mt-2.5 flex items-center gap-1.5 font-medium">
              <span className="material-symbols-outlined text-[15px] text-emerald-600 dark:text-emerald-400">
                check_circle
              </span>
              {t('cardPloExceedTarget')}
            </p>
          </div>
        </div>

        {/* Card 3: Phân loại học lực */}
        <div className="bg-white dark:bg-[#1E1F20] p-6 rounded-3xl border-none shadow-sm dark:shadow-none flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-[#8E918F]">
              {t('cardRankTitle')}
            </span>
            <span className="w-8 h-8 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] text-gray-700 dark:text-[#C4C7C5] flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">pie_chart</span>
            </span>
          </div>

          <div>
            {/* Multi-segment progress visual */}
            <div className="flex h-2.5 rounded-full overflow-hidden gap-1 bg-[#E1E5EA] dark:bg-[#282A2C] mb-3">
              <div
                className="bg-[#007BFF] dark:bg-[#A8C7FA] h-full rounded-l"
                style={{ width: '52.4%' }}
                title={t('cardRankExcellentTitle')}
              />
              <div
                className="bg-blue-300 dark:bg-blue-400 h-full"
                style={{ width: '28.6%' }}
                title={t('cardRankGoodTitle')}
              />
              <div
                className="bg-gray-400 dark:bg-gray-500 h-full"
                style={{ width: '14.3%' }}
                title={t('cardRankAvgTitle')}
              />
              <div
                className="bg-red-400 h-full rounded-r"
                style={{ width: '4.7%' }}
                title={t('cardRankRiskTitle')}
              />
            </div>

            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[12px]">
              <div className="flex items-center gap-1.5 text-gray-800 dark:text-[#C4C7C5]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#007BFF] dark:bg-[#A8C7FA] shrink-0" />
                <span>{t('cardRankExcellentShort')} <strong>22 (52.4%)</strong></span>
              </div>
              <div className="flex items-center gap-1.5 text-gray-800 dark:text-[#C4C7C5]">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-300 dark:bg-blue-400 shrink-0" />
                <span>{t('cardRankGoodShort')} <strong>12 (28.6%)</strong></span>
              </div>
              <div className="flex items-center gap-1.5 text-gray-600 dark:text-[#8E918F]">
                <span className="w-2.5 h-2.5 rounded-full bg-gray-400 dark:bg-gray-500 shrink-0" />
                <span>{t('cardRankAvgShort')} <strong>6 (14.3%)</strong></span>
              </div>
              <div className="flex items-center gap-1.5 text-red-700 dark:text-[#F28B82] font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400 shrink-0" />
                <span>{t('cardRankRiskShort')} <strong>2 (4.7%)</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Trợ lý AI Khảo thí & Cảnh báo Sớm (High-Tech Alert Card) */}
        <div className="bg-white dark:bg-[#1E1F20] text-gray-900 dark:text-[#E3E3E3] rounded-3xl p-6 shadow-sm dark:shadow-none border-none flex flex-col justify-between gap-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] text-[11px] font-semibold">
              <span className="material-symbols-outlined text-[14px]">psychology</span>
              {t('cardAiBadge')}
            </span>
            <span className="text-[11px] font-mono text-gray-600 dark:text-[#C4C7C5] bg-[#E1E5EA] dark:bg-[#282A2C] px-2.5 py-0.5 rounded-full">
              {t('cardAiRealtime')}
            </span>
          </div>

          <div>
            <p className="text-[13px] text-gray-700 dark:text-[#C4C7C5] leading-snug">
              {t('cardAiAlertPrefix')}{' '}
              <strong className="text-red-700 dark:text-[#F28B82] font-semibold">{t('cardAiAlertCount')}</strong>{' '}
              {t('cardAiAlertMid')}{' '}
              <strong className="text-amber-700 dark:text-[#FFB784]">{t('cardAiAlertPlo')}</strong>
              {t('cardAiAlertSuffix')}
            </p>
            <button
              type="button"
              onClick={onSendAiSuggestion}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-[#A8C7FA] hover:underline transition-colors group cursor-pointer border-none bg-transparent"
            >
              <span>{t('cardAiAction')}</span>
              <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          2. CONTROL & FILTER BAR (GRADEBOOK CONTROL BAR)
          Zero borders, flat MD3 layout
          ========================================================================= */}
      <div className="bg-white dark:bg-[#1E1F20] p-5 sm:p-6 rounded-3xl border-none shadow-sm dark:shadow-none flex flex-col gap-4">
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4">
          {/* Search & Course Selector */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[240px]">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-[20px]">
                search
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-full bg-[#F0F4F8] dark:bg-[#131314] pl-10 pr-4 py-2.5 rounded-full text-xs sm:text-sm text-gray-900 dark:text-[#E3E3E3] placeholder:text-gray-400 dark:placeholder:text-[#8E918F] border-none outline-none transition-all"
              />
            </div>

            {/* Course Select */}
            <CustomSelect<string>
              variant="pill"
              value={selectedCourse}
              onChange={setSelectedCourse}
              options={[
                { value: 'cs202', label: t('courseOpt1'), icon: 'menu_book' },
                { value: 'cs301', label: t('courseOpt2'), icon: 'menu_book' },
                { value: 'it101', label: t('courseOpt3'), icon: 'menu_book' },
                { value: 'cs205', label: t('courseOpt4'), icon: 'menu_book' },
                { value: 'all', label: t('courseOptAll'), icon: 'menu_book' },
              ]}
              className="shrink-0 max-w-[300px]"
            />

            {/* Evaluation Filter */}
            <CustomSelect<string>
              variant="pill"
              value={evaluationFilter}
              onChange={setEvaluationFilter}
              options={[
                { value: 'all', label: t('evalOptAll'), icon: 'filter_list' },
                { value: 'quiz', label: t('evalOptQuiz'), icon: 'filter_list' },
                { value: 'lab', label: t('evalOptLab'), icon: 'filter_list' },
                { value: 'exam', label: t('evalOptExam'), icon: 'filter_list' },
              ]}
              className="shrink-0 min-w-[230px]"
            />
          </div>

          {/* View Toggle Mode & Main Actions */}
          <div className="flex items-center justify-between xl:justify-end gap-3 flex-wrap">
            {/* View Toggle Pills */}
            <div className="p-1 bg-[#E1E5EA] dark:bg-[#282A2C] rounded-full flex items-center border-none">
              <button
                type="button"
                onClick={() => setViewMode('scores')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer border-none ${viewMode === 'scores'
                    ? 'bg-white dark:bg-[#1E1F20] text-gray-900 dark:text-[#E3E3E3] shadow-xs'
                    : 'text-gray-600 dark:text-[#C4C7C5] hover:text-gray-900 dark:hover:text-[#E3E3E3]'
                  }`}
              >
                <span className="material-symbols-outlined text-[17px]">table_chart</span>
                {t('viewScores')}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('plo')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer border-none ${viewMode === 'plo'
                    ? 'bg-white dark:bg-[#1E1F20] text-gray-900 dark:text-[#E3E3E3] shadow-xs'
                    : 'text-gray-600 dark:text-[#C4C7C5] hover:text-gray-900 dark:hover:text-[#E3E3E3]'
                  }`}
              >
                <span className="material-symbols-outlined text-[17px]">hub</span>
                {t('viewPlo')}
              </button>
            </div>

            {/* Action Buttons & Primary CTAs */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleExportExcel}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-gray-700 dark:text-[#C4C7C5] hover:bg-gray-100 dark:hover:bg-[#282A2C] border-none bg-transparent text-xs font-semibold transition-colors cursor-pointer"
                title={t('exportExcelTitle')}
              >
                <span className="material-symbols-outlined text-[17px] text-emerald-600 dark:text-emerald-400">
                  table_view
                </span>
                <span className="hidden sm:inline">{t('exportExcel')}</span>
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-gray-700 dark:text-[#C4C7C5] hover:bg-gray-100 dark:hover:bg-[#282A2C] border-none bg-transparent text-xs font-semibold transition-colors cursor-pointer"
                title={t('exportPdfTitle')}
              >
                <span className="material-symbols-outlined text-[17px] text-red-600 dark:text-[#F28B82]">
                  picture_as_pdf
                </span>
                <span className="hidden sm:inline">{t('exportPdf')}</span>
              </button>

              <button
                type="button"
                onClick={handleAiAutoGrade}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] hover:brightness-95 text-xs font-semibold shadow-xs transition-all cursor-pointer border-none"
              >
                <span className="material-symbols-outlined text-[17px]">smart_toy</span>
                <span>{t('aiGradeBtn')}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsWeightModalOpen(true)}
                className="w-9 h-9 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] hover:opacity-85 text-gray-700 dark:text-[#C4C7C5] flex items-center justify-center transition-colors cursor-pointer border-none"
                title={t('weightConfigTitle')}
              >
                <span className="material-symbols-outlined text-[19px]">settings_input_component</span>
              </button>
            </div>
          </div>
        </div>

        {/* Active Filter Badges & Formula Summary */}
        <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-200 dark:border-slate-800 flex-wrap gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-slate-500 dark:text-slate-400 font-bold">
              {t('formulaLabel')}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold border border-slate-200/80 dark:border-slate-700">
              {t('formulaAttendance', { percent: weights.attendance })}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold border border-slate-200/80 dark:border-slate-700">
              {t('formulaQuiz', { percent: weights.quiz })}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold border border-slate-200/80 dark:border-slate-700">
              {t('formulaLab', { percent: weights.lab })}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold border border-slate-200/80 dark:border-slate-700">
              {t('formulaMidterm', { percent: weights.midterm })}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold border border-slate-200/80 dark:border-slate-700">
              {t('formulaFinal', { percent: weights.final })}
            </span>
          </div>

          <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
            <span>
              {t('displayLabel')}{' '}
              <strong className="text-slate-900 dark:text-slate-100 font-bold">
                {filteredStudents.length} / {aiAnalysis.totalStudents ?? students.length}
              </strong>{' '}
              {t('displayCountSuffix')}
            </span>
            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
            <span className="text-blue-600 dark:text-blue-400 font-semibold">
              {t('updatedAgo')}
            </span>
          </div>
        </div>
      </div>

      {viewMode === 'plo' ? (
        <OutcomeAttainmentDashboard
          classId={classId || 'cls-cs202'}
          courseId={activeCourseId}
          isTeacher={true}
        />
      ) : (
        <>
          {/* =========================================================================
              3. COMPREHENSIVE GRADEBOOK TABLE & PLO COMPETENCY MATRIX
              Zero borders, flat MD3 layout
              ========================================================================= */}
          <div className="bg-white dark:bg-[#1E1F20] rounded-3xl border-none shadow-sm dark:shadow-none overflow-hidden flex flex-col">
        {/* Table Header Toolbar */}
        <div className="px-6 py-4 bg-[#F0F4F8] dark:bg-[#131314] flex items-center justify-between gap-4 flex-wrap border-none">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-gray-800 dark:text-[#E3E3E3] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isAllSelected}
                onChange={handleSelectAll}
                className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
              />
              <span>{t('selectAllClass', { count: filteredStudents.length })}</span>
            </label>
            <span className="text-gray-500 dark:text-[#8E918F] text-xs hidden sm:inline">
              {t('selectedCountLabel')}{' '}
              <strong className="text-gray-900 dark:text-[#E3E3E3]">{selectedStudentIds.length}</strong>{' '}
              {t('selectedCountUnit')}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-gray-600 dark:text-[#C4C7C5] font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-[#007BFF] dark:bg-[#A8C7FA]" /> {t('legendGood')}
            </span>
            <span className="flex items-center gap-1.5 text-gray-600 dark:text-[#C4C7C5] font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-300 dark:bg-blue-400" /> {t('legendFair')}
            </span>
            <span className="flex items-center gap-1.5 text-red-700 dark:text-[#F28B82] font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-red-400" /> {t('legendWarning')}
            </span>
          </div>
        </div>

        {/* Table Container with Horizontal Scroll */}
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse min-w-[1280px]">
            <thead>
              <tr className="bg-[#F0F4F8] dark:bg-[#131314] text-gray-500 dark:text-[#8E918F] font-semibold text-[11px] uppercase tracking-wider border-none select-none">
                <th className="py-4 px-4 w-12 text-center align-middle sticky left-0 bg-[#F0F4F8] dark:bg-[#131314] z-20">
                  #
                </th>
                <th className="py-4 px-4 min-w-[260px] align-middle sticky left-12 bg-[#F0F4F8] dark:bg-[#131314] z-20">
                  {t('colStudent')}
                </th>
                <th className="py-4 px-3 w-20 min-w-[75px] text-center align-middle">
                  {t('colAttendance')}<br />
                  <span className="text-[10px] text-gray-400 dark:text-[#8E918F] font-normal">
                    {weights.attendance}%
                  </span>
                </th>
                <th className="py-4 px-3 w-20 min-w-[75px] text-center align-middle">
                  {t('colQuiz')}<br />
                  <span className="text-[10px] text-gray-400 dark:text-[#8E918F] font-normal">
                    {weights.quiz}%
                  </span>
                </th>
                <th className="py-4 px-3 w-20 min-w-[75px] text-center align-middle">
                  {t('colLab')}<br />
                  <span className="text-[10px] text-gray-400 dark:text-[#8E918F] font-normal">
                    {weights.lab}%
                  </span>
                </th>
                <th className="py-4 px-3 w-20 min-w-[75px] text-center align-middle">
                  {t('colMidterm')}<br />
                  <span className="text-[10px] text-gray-400 dark:text-[#8E918F] font-normal">
                    {weights.midterm}%
                  </span>
                </th>
                <th className="py-4 px-3 w-20 min-w-[75px] text-center align-middle">
                  {t('colFinal')}<br />
                  <span className="text-[10px] text-gray-400 dark:text-[#8E918F] font-normal">
                    {weights.final}%
                  </span>
                </th>
                <th className="py-4 px-4 w-24 min-w-[85px] text-center align-middle font-bold text-blue-600 dark:text-[#A8C7FA]">
                  {t('colTotal10')}<br />
                  <span className="text-[10px] font-normal text-blue-600/70 dark:text-[#A8C7FA]/70">
                    {t('colScale10')}
                  </span>
                </th>
                <th className="py-4 px-3 w-20 min-w-[75px] text-center align-middle">
                  {t('colLetterGrade')}
                </th>

                {/* PLO Matrix Headers */}
                <th
                  className="py-4 px-4 w-28 min-w-[110px] text-center align-middle"
                  title={t('colPlo1Title')}
                >
                  PLO-01<br />
                  <span className="text-[10px] text-gray-400 dark:text-[#8E918F] font-normal">
                    {t('colPlo1Sub')}
                  </span>
                </th>
                <th
                  className="py-4 px-4 w-28 min-w-[110px] text-center align-middle"
                  title={t('colPlo2Title')}
                >
                  PLO-02<br />
                  <span className="text-[10px] text-gray-400 dark:text-[#8E918F] font-normal">
                    {t('colPlo2Sub')}
                  </span>
                </th>
                <th
                  className="py-4 px-4 w-28 min-w-[110px] text-center align-middle"
                  title={t('colPlo3Title')}
                >
                  PLO-03<br />
                  <span className="text-[10px] text-gray-400 dark:text-[#8E918F] font-normal">
                    {t('colPlo3Sub')}
                  </span>
                </th>
                <th
                  className="py-4 px-4 w-28 min-w-[110px] text-center align-middle"
                  title={t('colPlo4Title')}
                >
                  PLO-04<br />
                  <span className="text-[10px] text-gray-400 dark:text-[#8E918F] font-normal">
                    {t('colPlo4Sub')}
                  </span>
                </th>

                <th className="py-4 px-4 w-28 min-w-[110px] text-right align-middle sticky right-0 bg-[#F0F4F8] dark:bg-[#131314] z-20">
                  {t('colActions')}
                </th>
              </tr>
            </thead>
            <tbody className="text-xs sm:text-sm text-gray-800 dark:text-[#E3E3E3] font-medium border-none">
              {filteredStudents.map((s, idx) => {
                const isSelected = selectedStudentIds.includes(s.id);
                const isWarning =
                  s.ploStatus === 'NEEDS_SUPPORT' ||
                  Boolean(s.warning) ||
                  (s.totalGpa && s.totalGpa < 5.0) ||
                  s.finalScore < 5.0;
                const isRowFailingPlo3 = Boolean(s.plo3?.isHole);

                return (
                  <tr
                    key={s.id}
                    className={`transition-colors group border-none ${isWarning
                        ? 'hover:bg-red-50/50 dark:hover:bg-[#3C1919]/30'
                        : isSelected
                          ? 'bg-blue-50/40 dark:bg-[#1A2E4D]/30 hover:bg-blue-50/60 dark:hover:bg-[#1A2E4D]/50'
                          : 'hover:bg-black/[0.03] dark:hover:bg-[#282A2C]'
                      }`}
                  >
                    {/* Checkbox sticky */}
                    <td
                      className={`py-5 px-4 text-center align-middle sticky left-0 z-10 transition-colors ${isWarning
                          ? 'bg-red-50/80 dark:bg-[#3C1919]/50 group-hover:bg-red-100/80 dark:group-hover:bg-[#3C1919]/70'
                          : isSelected
                            ? 'bg-blue-50/80 dark:bg-[#1A2E4D] group-hover:bg-blue-100/80 dark:group-hover:bg-[#1A2E4D]/80'
                            : 'bg-white dark:bg-[#1E1F20] group-hover:bg-[#F0F4F8] dark:group-hover:bg-[#282A2C]'
                        }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleStudent(s.id)}
                        className={`w-4 h-4 rounded cursor-pointer ${isWarning ? 'accent-red-600' : 'accent-blue-600'
                          }`}
                      />
                    </td>

                    {/* Student Info sticky */}
                    <td
                      className={`py-5 px-4 align-middle sticky left-12 z-10 transition-colors ${isWarning
                          ? 'bg-red-50/80 dark:bg-[#3C1919]/50 group-hover:bg-red-100/80 dark:group-hover:bg-[#3C1919]/70'
                          : isSelected
                            ? 'bg-blue-50/80 dark:bg-[#1A2E4D] group-hover:bg-blue-100/80 dark:group-hover:bg-[#1A2E4D]/80'
                            : 'bg-white dark:bg-[#1E1F20] group-hover:bg-[#F0F4F8] dark:group-hover:bg-[#282A2C]'
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-xs ${isWarning
                              ? 'bg-rose-100 dark:bg-[#3C1919] text-rose-800 dark:text-[#F28B82]'
                              : s.avatarColor || 'bg-[#E1E5EA] dark:bg-[#282A2C] text-gray-700 dark:text-[#C4C7C5]'
                            }`}
                        >
                          {s.avatar || 'SV'}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              onClick={() => setSelectedStudentForProfile(s)}
                              className="font-semibold text-gray-900 dark:text-[#E3E3E3] hover:text-blue-600 dark:hover:text-[#A8C7FA] cursor-pointer truncate text-sm"
                            >
                              {s.name}
                            </span>
                            {isWarning && (
                              <span className="whitespace-nowrap px-2 py-0.5 rounded-full bg-red-100 dark:bg-[#3C1919] text-red-800 dark:text-[#F28B82] font-semibold text-[10px] uppercase shrink-0">
                                {t('badgeWarning')}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-gray-500 dark:text-[#8E918F] text-xs">
                            <span className="font-mono font-medium">
                              {s.studentCode}
                            </span>
                            <span>•</span>
                            <span className="truncate">{s.email}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Component Scores */}
                    <td className="py-5 px-3 text-center align-middle font-mono font-bold text-gray-800 dark:text-[#E3E3E3]">
                      {s.attendanceScore.toFixed(1)}
                    </td>
                    <td
                      className={`py-5 px-3 text-center align-middle font-mono font-bold ${s.quizScore < 5.0
                          ? 'text-red-700 dark:text-[#F28B82] font-extrabold'
                          : 'text-gray-800 dark:text-[#E3E3E3]'
                        }`}
                    >
                      {s.quizScore.toFixed(1)}
                    </td>
                    <td
                      className={`py-5 px-3 text-center align-middle font-mono font-bold ${s.labScore < 5.0
                          ? 'text-red-700 dark:text-[#F28B82] font-extrabold'
                          : 'text-gray-800 dark:text-[#E3E3E3]'
                        }`}
                    >
                      {s.labScore.toFixed(1)}
                    </td>
                    <td
                      className={`py-5 px-3 text-center align-middle font-mono font-bold ${s.midtermScore < 5.0
                          ? 'text-red-700 dark:text-[#F28B82] font-extrabold'
                          : 'text-gray-800 dark:text-[#E3E3E3]'
                        }`}
                    >
                      {s.midtermScore.toFixed(1)}
                    </td>
                    <td
                      className={`py-5 px-3 text-center align-middle font-mono font-bold ${s.finalScore < 5.0
                          ? 'text-red-700 dark:text-[#F28B82] font-extrabold'
                          : 'text-gray-800 dark:text-[#E3E3E3]'
                        }`}
                    >
                      {s.finalScore.toFixed(1)}
                    </td>

                    {/* Total 10 Highlight Cell */}
                    <td
                      className={`py-5 px-4 text-center align-middle font-mono font-bold text-sm ${isWarning
                          ? 'text-red-700 dark:text-[#F28B82]'
                          : 'text-blue-600 dark:text-[#A8C7FA]'
                        }`}
                    >
                      {(s.totalGpa ?? s.finalScore).toFixed(2)}
                    </td>

                    {/* Letter Grade */}
                    <td className="py-5 px-3 text-center align-middle">
                      <span
                        className={`whitespace-nowrap inline-flex items-center px-3 py-1 rounded-full font-semibold text-xs ${isWarning
                            ? 'bg-red-100 dark:bg-[#3C1919] text-red-800 dark:text-[#F28B82]'
                            : (s.totalGpa ?? s.finalScore) >= 8.5
                              ? 'bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F]'
                              : 'bg-[#E1E5EA] dark:bg-[#282A2C] text-gray-800 dark:text-[#C4C7C5]'
                          }`}
                      >
                        {s.letterGrade}
                      </span>
                    </td>

                    {/* PLO-01 */}
                    <td className="py-5 px-4 align-middle">
                      <div className="flex flex-col gap-1 items-center">
                        <span className="whitespace-nowrap font-mono text-[11px] font-semibold text-blue-600 dark:text-[#A8C7FA]">
                          {s.plo1?.status || t('ploPassedStatus', { percent: s.ploPercent })}
                        </span>
                        <div className="w-16 h-1.5 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${(s.plo1?.percent ?? s.ploPercent) >= 80
                                ? 'bg-[#007BFF] dark:bg-[#A8C7FA]'
                                : (s.plo1?.percent ?? s.ploPercent) >= 50
                                  ? 'bg-gray-400 dark:bg-gray-500'
                                  : 'bg-red-500 dark:bg-[#F28B82]'
                              }`}
                            style={{
                              width: `${s.plo1?.percent ?? s.ploPercent}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* PLO-02 */}
                    <td className="py-5 px-4 align-middle">
                      <div className="flex flex-col gap-1 items-center">
                        <span className="whitespace-nowrap font-mono text-[11px] font-semibold text-blue-600 dark:text-[#A8C7FA]">
                          {s.plo2?.status || t('ploPassedStatus', { percent: Math.max(s.ploPercent - 3, 45) })}
                        </span>
                        <div className="w-16 h-1.5 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${(s.plo2?.percent ?? s.ploPercent) >= 80
                                ? 'bg-[#007BFF] dark:bg-[#A8C7FA]'
                                : (s.plo2?.percent ?? s.ploPercent) >= 50
                                  ? 'bg-gray-400 dark:bg-gray-500'
                                  : 'bg-red-500 dark:bg-[#F28B82]'
                              }`}
                            style={{
                              width: `${s.plo2?.percent ?? Math.max(s.ploPercent - 3, 45)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* PLO-03 (Warning Check) */}
                    <td className="py-5 px-4 align-middle">
                      <div className="flex flex-col gap-1 items-center">
                        {isRowFailingPlo3 ? (
                          <span className="whitespace-nowrap font-mono text-[11px] font-semibold text-red-700 dark:text-[#F28B82] flex items-center gap-1">
                            <span className="material-symbols-outlined text-[13px]">warning</span>
                            {s.plo3?.status || t('ploHoleStatus')}
                          </span>
                        ) : (
                          <span className="whitespace-nowrap font-mono text-[11px] font-semibold text-blue-600 dark:text-[#A8C7FA]">
                            {s.plo3?.status || t('ploPassedStatus', { percent: Math.max(s.ploPercent - 5, 50) })}
                          </span>
                        )}
                        <div
                          className={`w-16 h-1.5 rounded-full overflow-hidden ${isRowFailingPlo3
                              ? 'bg-red-200 dark:bg-red-950'
                              : 'bg-[#E1E5EA] dark:bg-[#282A2C]'
                            }`}
                        >
                          <div
                            className={`h-full rounded-full ${isRowFailingPlo3
                                ? 'bg-red-500 dark:bg-[#F28B82]'
                                : (s.plo3?.percent ?? s.ploPercent) >= 80
                                  ? 'bg-[#007BFF] dark:bg-[#A8C7FA]'
                                  : 'bg-gray-400 dark:bg-gray-500'
                              }`}
                            style={{
                              width: `${s.plo3?.percent ?? (isRowFailingPlo3 ? 32 : 88)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* PLO-04 */}
                    <td className="py-5 px-4 align-middle">
                      <div className="flex flex-col gap-1 items-center">
                        <span className="whitespace-nowrap font-mono text-[11px] font-semibold text-blue-600 dark:text-[#A8C7FA]">
                          {s.plo4?.status || t('ploPassedStatus', { percent: Math.max(s.ploPercent - 2, 45) })}
                        </span>
                        <div className="w-16 h-1.5 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${(s.plo4?.percent ?? s.ploPercent) >= 80
                                ? 'bg-[#007BFF] dark:bg-[#A8C7FA]'
                                : (s.plo4?.percent ?? s.ploPercent) >= 50
                                  ? 'bg-gray-400 dark:bg-gray-500'
                                  : 'bg-red-500 dark:bg-[#F28B82]'
                              }`}
                            style={{
                              width: `${s.plo4?.percent ?? Math.max(s.ploPercent - 2, 45)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Action sticky right */}
                    <td
                      className={`py-5 px-4 text-right align-middle sticky right-0 z-10 transition-colors ${isWarning
                          ? 'bg-red-50/80 dark:bg-[#3C1919]/50 group-hover:bg-red-100/80 dark:group-hover:bg-[#3C1919]/70'
                          : isSelected
                            ? 'bg-blue-50/80 dark:bg-[#1A2E4D] group-hover:bg-blue-100/80 dark:group-hover:bg-[#1A2E4D]/80'
                            : 'bg-white dark:bg-[#1E1F20] group-hover:bg-[#F0F4F8] dark:group-hover:bg-[#282A2C]'
                        }`}
                    >
                      <div className="flex items-center justify-end gap-1 text-gray-500 dark:text-[#8E918F]">
                        {isWarning ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onInterveneClick(s)}
                              className="p-2 rounded-full bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] hover:brightness-95 transition-all cursor-pointer border-none"
                              title={t('actionCreateAiTest')}
                            >
                              <span className="material-symbols-outlined text-[17px]">build</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => notify(t('toastUrgentReminder', { name: s.name }))}
                              className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-red-600 dark:text-[#F28B82] transition-colors cursor-pointer border-none bg-transparent"
                              title={t('actionSendReminder')}
                            >
                              <span className="material-symbols-outlined text-[17px]">
                                notification_important
                              </span>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setSelectedStudentForProfile(s)}
                              className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-gray-500 dark:text-[#C4C7C5] hover:text-blue-600 dark:hover:text-[#A8C7FA] transition-colors cursor-pointer border-none bg-transparent"
                              title={t('actionViewProfile')}
                            >
                              <span className="material-symbols-outlined text-[17px]">
                                account_box
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => notify(t('toastOpenFeedback', { name: s.name }))}
                              className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-gray-500 dark:text-[#C4C7C5] hover:text-blue-600 dark:hover:text-[#A8C7FA] transition-colors cursor-pointer border-none bg-transparent"
                              title={t('actionSendComment')}
                            >
                              <span className="material-symbols-outlined text-[17px]">
                                chat_bubble_outline
                              </span>
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => notify(t('toastMoreOptions', { name: s.name }))}
                          className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-gray-400 hover:text-gray-700 dark:hover:text-[#E3E3E3] transition-colors cursor-pointer border-none bg-transparent"
                        >
                          <span className="material-symbols-outlined text-[17px]">more_vert</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Table Footer Pagination & Batch Actions */}
        <div className="px-6 py-4 bg-white dark:bg-[#1E1F20] flex items-center justify-between border-none flex-wrap gap-3">
          <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-[#8E918F]">
            <span>
              {t('paginationShowing')}{' '}
              <strong className="text-gray-900 dark:text-[#E3E3E3]">{filteredStudents.length}</strong>{' '}
              {t('paginationOfTotal', { page: currentPage })}
            </span>
            <div className="flex items-center gap-2">
              <span>{t('perPage')}</span>
              <CustomSelect<string>
                variant="pill"
                value={pageSize}
                onChange={setPageSize}
                options={[
                  { value: '10', label: '10' },
                  { value: '20', label: '20' },
                  { value: '50', label: '50' },
                  { value: 'all', label: t('perPageAll') },
                ]}
                className="min-w-[85px]"
              />
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(1)}
              className="p-2 rounded-full text-gray-500 dark:text-[#8E918F] hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed border-none bg-transparent"
            >
              <span className="material-symbols-outlined text-[18px]">first_page</span>
            </button>
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-2 rounded-full text-gray-500 dark:text-[#8E918F] hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed border-none bg-transparent"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentPage(1)}
              className={`w-8 h-8 rounded-full font-semibold text-xs cursor-pointer border-none transition-all ${currentPage === 1
                  ? 'bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F]'
                  : 'hover:bg-[#E1E5EA] dark:hover:bg-[#282A2C] text-gray-700 dark:text-[#C4C7C5] bg-transparent'
                }`}
            >
              1
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage(2)}
              className={`w-8 h-8 rounded-full font-semibold text-xs cursor-pointer border-none transition-all ${currentPage === 2
                  ? 'bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F]'
                  : 'hover:bg-[#E1E5EA] dark:hover:bg-[#282A2C] text-gray-700 dark:text-[#C4C7C5] bg-transparent'
                }`}
            >
              2
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage(3)}
              className={`w-8 h-8 rounded-full font-semibold text-xs cursor-pointer border-none transition-all ${currentPage === 3
                  ? 'bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F]'
                  : 'hover:bg-[#E1E5EA] dark:hover:bg-[#282A2C] text-gray-700 dark:text-[#C4C7C5] bg-transparent'
                }`}
            >
              3
            </button>

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(5, p + 1))}
              className="p-2 rounded-full text-gray-500 dark:text-[#8E918F] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer border-none bg-transparent"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage(5)}
              className="p-2 rounded-full text-gray-500 dark:text-[#8E918F] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer border-none bg-transparent"
            >
              <span className="material-symbols-outlined text-[18px]">last_page</span>
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          4. BOTTOM SECTION: PLO COMPETENCY DEEP-DIVE & AI PEDAGOGICAL RECOMMENDATIONS
          Zero borders, flat MD3 Elevated Cards
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: 5 PLOs Radar/Bar Distribution Analytics (7 Cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#1E1F20] p-6 rounded-3xl border-none shadow-sm dark:shadow-none flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-[#E3E3E3]">
                {t('benchmarkTitle')}
              </h2>
              <p className="text-xs text-gray-500 dark:text-[#8E918F] mt-0.5">
                {t('benchmarkDesc')}
              </p>
            </div>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] text-gray-800 dark:text-[#C4C7C5]">
              {t('benchmarkTerm')}
            </span>
          </div>

          {/* Competency Visual Matrix Bars */}
          <div className="flex flex-col gap-4">
            {/* PLO-01 */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-semibold text-gray-800 dark:text-[#C4C7C5]">
                  {t('plo1Full')}
                </span>
                <span className="font-mono font-semibold text-blue-600 dark:text-[#A8C7FA]">
                  {t('plo1Stat')}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] overflow-hidden">
                <div className="h-full bg-[#007BFF] dark:bg-[#A8C7FA] rounded-full" style={{ width: '91.4%' }} />
              </div>
            </div>

            {/* PLO-02 */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-semibold text-gray-800 dark:text-[#C4C7C5]">
                  {t('plo2Full')}
                </span>
                <span className="font-mono font-semibold text-blue-600 dark:text-[#A8C7FA]">
                  {t('plo2Stat')}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] overflow-hidden">
                <div className="h-full bg-[#007BFF] dark:bg-[#A8C7FA] rounded-full" style={{ width: '88.5%' }} />
              </div>
            </div>

            {/* PLO-03 (Chỉ tiêu thấp nhất cần can thiệp) - Highlighted in red alert box */}
            <div className="flex flex-col gap-1.5 p-4 rounded-2xl bg-red-50 dark:bg-[#3C1919] border-none text-red-900 dark:text-[#F28B82]">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-semibold text-red-700 dark:text-[#F28B82] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[17px]">error</span>
                  {t('plo3Full')}
                </span>
                <span className="font-mono font-bold text-red-700 dark:text-[#F28B82]">
                  {t('plo3Stat')}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-red-100 dark:bg-red-950 overflow-hidden">
                <div className="h-full bg-red-500 dark:bg-[#F28B82] rounded-full" style={{ width: '71.4%' }} />
              </div>
            </div>

            {/* PLO-04 */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-semibold text-gray-800 dark:text-[#C4C7C5]">
                  {t('plo4Full')}
                </span>
                <span className="font-mono font-semibold text-blue-600 dark:text-[#A8C7FA]">
                  {t('plo4Stat')}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] overflow-hidden">
                <div className="h-full bg-[#007BFF] dark:bg-[#A8C7FA] rounded-full" style={{ width: '85.7%' }} />
              </div>
            </div>

            {/* PLO-05 */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-semibold text-gray-800 dark:text-[#C4C7C5]">
                  {t('plo5Full')}
                </span>
                <span className="font-mono font-semibold text-blue-600 dark:text-[#A8C7FA]">
                  {t('plo5Stat')}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] overflow-hidden">
                <div className="h-full bg-[#007BFF] dark:bg-[#A8C7FA] rounded-full" style={{ width: '92.8%' }} />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-black/5 dark:border-white/5 text-xs text-gray-500 dark:text-[#8E918F] flex-wrap gap-2">
            <span>
              {t('deptThreshold')} <strong className="text-gray-900 dark:text-[#E3E3E3] font-bold">&ge; 80.0%</strong>
            </span>
            <button
              type="button"
              onClick={() => notify(t('toastDownloadCdio'))}
              className="text-blue-600 dark:text-[#A8C7FA] hover:underline font-semibold flex items-center gap-1 cursor-pointer border-none bg-transparent"
            >
              {t('downloadCdio')}
              <span className="material-symbols-outlined text-[16px]">download</span>
            </button>
          </div>
        </div>

        {/* Right: AI Pedagogical Intervention & Remedial Quiz Generator (5 Cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1E1F20] p-6 rounded-3xl border-none shadow-sm dark:shadow-none flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">psychology_alt</span>
                </span>
                <div>
                  <h3 className="font-semibold text-sm sm:text-base text-gray-900 dark:text-[#E3E3E3]">
                    {t('socraticTitle')}
                  </h3>
                  <p className="text-[11px] text-gray-500 dark:text-[#8E918F] font-medium">
                    {t('socraticSub')}
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] text-gray-800 dark:text-[#C4C7C5] text-[11px] font-semibold border-none">
                {t('feasibleBadge')}
              </span>
            </div>

            {/* Recommendation Items */}
            <div className="flex flex-col gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-start gap-3">
                <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 text-[20px] shrink-0 mt-0.5">
                  quiz
                </span>
                <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong className="font-bold text-slate-900 dark:text-slate-100">
                    {t('rec1Title')}
                  </strong>{' '}
                  {t('rec1Desc')}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-start gap-3">
                <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 text-[20px] shrink-0 mt-0.5">
                  group_add
                </span>
                <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong className="font-bold text-slate-900 dark:text-slate-100">
                    {t('rec2Title')}
                  </strong>{' '}
                  {t('rec2DescPrefix')} <strong>Phạm Văn Hùng</strong> {t('rec2DescMid')}{' '}
                  <strong></strong> {t('rec2DescSuffix')}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] border-none flex items-start gap-3">
                <span className="material-symbols-outlined text-blue-600 dark:text-[#A8C7FA] text-[20px] shrink-0 mt-0.5">
                  tune
                </span>
                <div className="text-xs text-gray-700 dark:text-[#C4C7C5] leading-relaxed">
                  <strong className="font-semibold text-gray-900 dark:text-[#E3E3E3]">
                    {t('rec3Title')}
                  </strong>{' '}
                  {t('rec3Desc')}
                </div>
              </div>
            </div>
          </div>

          {/* Remedial Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleApplyAiRecommendation}
              className="w-full sm:flex-1 py-2.5 px-5 rounded-full bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] hover:brightness-95 font-semibold text-xs text-center transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer border-none"
            >
              <span className="material-symbols-outlined text-[18px]">bolt</span>
              {t('applyAiNow')}
            </button>
            <button
              type="button"
              onClick={() => setIsCustomQuizModalOpen(true)}
              className="w-full sm:w-auto py-2.5 px-5 rounded-full text-gray-700 dark:text-[#C4C7C5] hover:bg-gray-100 dark:hover:bg-[#282A2C] font-semibold text-xs transition-colors cursor-pointer border-none bg-transparent"
            >
              {t('customizeTestBtn')}
            </button>
          </div>
        </div>
      </div>
        </>
      )}

      {/* =========================================================================
          5. MODALS & POPUPS
          ========================================================================= */}
      {/* Weight Configuration Modal */}
      {isWeightModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1E1F20] w-full max-w-md rounded-3xl border-none shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-600 text-xl">
                  settings_input_component
                </span>
                <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                  {t('weightModalTitle')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsWeightModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-3.5 text-xs text-slate-700 dark:text-slate-300">
              <div className="flex items-center justify-between">
                <span>{t('weightAttendance')}</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    value={weights.attendance}
                    onChange={(e) =>
                      setWeights({ ...weights, attendance: Number(e.target.value) })
                    }
                    className="w-16 px-2 py-1 bg-slate-50 dark:bg-slate-800 border rounded font-mono font-bold text-right"
                  />
                  <span>%</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span>{t('weightQuiz')}</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    value={weights.quiz}
                    onChange={(e) =>
                      setWeights({ ...weights, quiz: Number(e.target.value) })
                    }
                    className="w-16 px-2 py-1 bg-slate-50 dark:bg-slate-800 border rounded font-mono font-bold text-right"
                  />
                  <span>%</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span>{t('weightLab')}</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    value={weights.lab}
                    onChange={(e) =>
                      setWeights({ ...weights, lab: Number(e.target.value) })
                    }
                    className="w-16 px-2 py-1 bg-slate-50 dark:bg-slate-800 border rounded font-mono font-bold text-right"
                  />
                  <span>%</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span>{t('weightMidterm')}</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    value={weights.midterm}
                    onChange={(e) =>
                      setWeights({ ...weights, midterm: Number(e.target.value) })
                    }
                    className="w-16 px-2 py-1 bg-slate-50 dark:bg-slate-800 border rounded font-mono font-bold text-right"
                  />
                  <span>%</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span>{t('weightFinal')}</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    value={weights.final}
                    onChange={(e) =>
                      setWeights({ ...weights, final: Number(e.target.value) })
                    }
                    className="w-16 px-2 py-1 bg-slate-50 dark:bg-slate-800 border rounded font-mono font-bold text-right"
                  />
                  <span>%</span>
                </div>
              </div>

              <div className="pt-2 border-t flex justify-between font-bold text-sm">
                <span>{t('weightTotal')}</span>
                <span
                  className={
                    weights.attendance +
                      weights.quiz +
                      weights.lab +
                      weights.midterm +
                      weights.final ===
                      100
                      ? 'text-emerald-600'
                      : 'text-rose-600'
                  }
                >
                  {weights.attendance +
                    weights.quiz +
                    weights.lab +
                    weights.midterm +
                    weights.final}
                  %
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsWeightModalOpen(false)}
                className="text-gray-700 dark:text-[#C4C7C5] hover:bg-gray-100 dark:hover:bg-[#282A2C] px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer border-none bg-transparent transition-colors"
              >
                {t('closeBtn')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsWeightModalOpen(false);
                  notify(t('toastUpdateWeights'));
                }}
                className="px-5 py-2.5 rounded-full text-xs font-semibold bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] hover:brightness-95 transition-all cursor-pointer border-none shadow-xs"
              >
                {t('saveConfigBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Quiz Modal */}
      {isCustomQuizModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1E1F20] w-full max-w-lg rounded-3xl border-none shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-600 text-xl">
                  tune
                </span>
                <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                  {t('customQuizTitle')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomQuizModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
              <div>
                <label className="font-bold block mb-1">{t('customQuizPloLabel')}</label>
                <CustomSelect<string>
                  value={customQuizPlo}
                  onChange={setCustomQuizPlo}
                  options={[
                    { value: 'plo03', label: t('customQuizOpt1') },
                    { value: 'plo01', label: t('customQuizOpt2') },
                    { value: 'plo02', label: t('customQuizOpt3') },
                    { value: 'plo04', label: t('customQuizOpt4') },
                  ]}
                />
              </div>

              <div>
                <label className="font-bold block mb-1">{t('customQuizCountLabel')}</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-300 font-bold text-blue-700 dark:text-blue-300"
                  >
                    {t('customQuiz20')}
                  </button>
                  <button
                    type="button"
                    className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 border font-medium"
                  >
                    {t('customQuiz30')}
                  </button>
                  <button
                    type="button"
                    className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 border font-medium"
                  >
                    {t('customQuiz10')}
                  </button>
                </div>
              </div>

              <div>
                <label className="font-bold block mb-1">{t('customQuizTargetLabel')}</label>
                <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg space-y-1.5 border">
                  <div className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="accent-blue-600" />
                    <span>Phạm Văn Hùng (22028204 - 32% PLO-03)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" defaultChecked className="accent-blue-600" />
                    <span>Vũ Đức Long (22028215 - 35% PLO-03)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCustomQuizModalOpen(false)}
                className="text-gray-700 dark:text-[#C4C7C5] hover:bg-gray-100 dark:hover:bg-[#282A2C] px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer border-none bg-transparent transition-colors"
              >
                {t('cancelBtn')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCustomQuizModalOpen(false);
                  notify(t('toastSendCustomQuiz'));
                }}
                className="px-5 py-2.5 rounded-full text-xs font-semibold bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] hover:brightness-95 transition-all flex items-center gap-1.5 cursor-pointer border-none shadow-xs"
              >
                <span className="material-symbols-outlined text-[16px]">bolt</span>
                {t('activateNowBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Profile Quick View Modal */}
      {selectedStudentForProfile && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1E1F20] w-full max-w-md rounded-3xl border-none shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${selectedStudentForProfile.avatarColor || 'bg-blue-100 text-blue-700'
                    }`}
                >
                  {selectedStudentForProfile.avatar}
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                    {selectedStudentForProfile.name}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {selectedStudentForProfile.studentCode} • {selectedStudentForProfile.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentForProfile(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border">
                  <div className="text-slate-500 text-[10px]">{t('profileGpaLabel')}</div>
                  <div className="font-mono font-bold text-base text-blue-600">
                    {(selectedStudentForProfile.totalGpa ?? selectedStudentForProfile.finalScore).toFixed(2)}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border">
                  <div className="text-slate-500 text-[10px]">{t('profileLetterLabel')}</div>
                  <div className="font-bold text-base text-slate-900 dark:text-slate-100">
                    {selectedStudentForProfile.letterGrade}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border">
                  <div className="text-slate-500 text-[10px]">{t('profilePloLabel')}</div>
                  <div className="font-mono font-bold text-base text-emerald-600">
                    {selectedStudentForProfile.ploPercent}%
                  </div>
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-2 border">
                <span className="font-bold text-slate-800 dark:text-slate-200 block">
                  {t('profilePloSection')}
                </span>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span>{t('profilePlo1')}</span>
                    <span className="font-bold font-mono">
                      {selectedStudentForProfile.plo1?.status || `${selectedStudentForProfile.ploPercent}%`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('profilePlo2')}</span>
                    <span className="font-bold font-mono">
                      {selectedStudentForProfile.plo2?.status || `${selectedStudentForProfile.ploPercent}%`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('profilePlo3')}</span>
                    <span
                      className={`font-bold font-mono ${selectedStudentForProfile.plo3?.isHole ? 'text-rose-600' : ''
                        }`}
                    >
                      {selectedStudentForProfile.plo3?.status || `${selectedStudentForProfile.ploPercent}%`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('profilePlo4')}</span>
                    <span className="font-bold font-mono">
                      {selectedStudentForProfile.plo4?.status || `${selectedStudentForProfile.ploPercent}%`}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedStudentForProfile(null)}
                className="text-gray-700 dark:text-[#C4C7C5] hover:bg-gray-100 dark:hover:bg-[#282A2C] px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer border-none bg-transparent transition-colors"
              >
                {t('closeBtn')}
              </button>
              <button
                type="button"
                onClick={() => {
                  const student = selectedStudentForProfile;
                  setSelectedStudentForProfile(null);
                  onInterveneClick(student);
                }}
                className="px-5 py-2.5 rounded-full text-xs font-semibold bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] hover:brightness-95 transition-all cursor-pointer border-none shadow-xs"
              >
                {t('profilePersonalSupport')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
