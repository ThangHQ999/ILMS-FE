'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { ClassItem } from '../../schemas/class.schema';

interface ClassAnalyticsSettingsTabProps {
  classInfo: ClassItem;
  onToast: (msg: string) => void;
}

export function ClassAnalyticsSettingsTab({
  classInfo,
  onToast,
}: ClassAnalyticsSettingsTabProps) {
  const t = useTranslations('classes.detail.analyticsSettings');
  const [enrollmentKey, setEnrollmentKey] = useState(
    classInfo.enrollmentKey || 'CS202-NET-AUTUMN24'
  );
  const [allowStudentPosts, setAllowStudentPosts] = useState(true);
  const [enableSocraticAi, setEnableSocraticAi] = useState(true);
  const [allowViewGpaStats, setAllowViewGpaStats] = useState(false);

  const handleGenerateNewKey = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'CS202-';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setEnrollmentKey(code);
    onToast(t('newCodeToast', { code }));
  };

  const handleSaveSettings = () => {
    onToast(t('savedToast'));
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Header */}
      <div className="flex items-center justify-between p-6 rounded-3xl bg-white dark:bg-[#1E1F20] border-none shadow-sm dark:shadow-none flex-wrap gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-[#E3E3E3]">
            {t('heading')}
          </h2>
          <p className="text-xs text-gray-500 dark:text-[#8E918F] mt-0.5">
            {t('subtitle', { name: classInfo.name, title: classInfo.title || '' })}
          </p>
        </div>
        <button
          type="button"
          onClick={handleSaveSettings}
          className="px-5 py-2.5 rounded-full bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] hover:brightness-95 font-semibold text-xs shadow-xs transition-all cursor-pointer border-none"
        >
          {t('saveChangesBtn')}
        </button>
      </div>

      {/* 4 Analytic KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-6 rounded-3xl bg-white dark:bg-[#1E1F20] border-none shadow-sm dark:shadow-none flex flex-col justify-between gap-3">
          <div className="text-xs font-semibold text-gray-500 dark:text-[#8E918F] uppercase tracking-wider">
            {t('completionRateLabel')}
          </div>
          <div className="text-3xl font-extrabold text-blue-600 dark:text-[#A8C7FA]">
            84.2%
          </div>
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">trending_up</span>
            <span>{t('completionTrend')}</span>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-[#1E1F20] border-none shadow-sm dark:shadow-none flex flex-col justify-between gap-3">
          <div className="text-xs font-semibold text-gray-500 dark:text-[#8E918F] uppercase tracking-wider">
            {t('classAvgLabel')}
          </div>
          <div className="text-3xl font-extrabold text-gray-900 dark:text-[#E3E3E3]">
            8.12<span className="text-xs font-normal text-gray-400 dark:text-[#8E918F]">/10</span>
          </div>
          <div className="text-xs text-gray-500 dark:text-[#8E918F]">
            {t('classAvgSub')}
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-[#1E1F20] border-none shadow-sm dark:shadow-none flex flex-col justify-between gap-3">
          <div className="text-xs font-semibold text-gray-500 dark:text-[#8E918F] uppercase tracking-wider">
            {t('aiQueriesLabel')}
          </div>
          <div className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
            1,420
          </div>
          <div className="text-xs text-gray-500 dark:text-[#8E918F]">
            {t('aiQueriesSub')}
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-white dark:bg-[#1E1F20] border-none shadow-sm dark:shadow-none flex flex-col justify-between gap-3">
          <div className="text-xs font-semibold text-red-700 dark:text-[#F28B82] uppercase tracking-wider">
            {t('needSupportLabel')}
          </div>
          <div className="text-3xl font-extrabold text-red-700 dark:text-[#F28B82]">
            {t('needSupportCount')}
          </div>
          <div className="text-xs text-red-600/80 dark:text-[#F28B82]/80">
            {t('needSupportSub')}
          </div>
        </div>
      </div>

      {/* Grade Distribution Gaussian SVG & Course Configuration Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Grade Distribution Chart */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#1E1F20] border-none shadow-sm dark:shadow-none flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-base text-gray-900 dark:text-[#E3E3E3]">
                {t('gaussianTitle')}
              </h3>
              <p className="text-xs text-gray-500 dark:text-[#8E918F]">{t('gaussianDesc')}</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#E1E5EA] dark:bg-[#282A2C] text-gray-800 dark:text-[#C4C7C5] font-semibold text-xs">
              {t('sampleSizeBadge')}
            </span>
          </div>

          {/* Inline Gaussian Distribution SVG Chart */}
          <div className="relative w-full h-48 py-2">
            <svg
              className="w-full h-full text-blue-600"
              fill="none"
              preserveAspectRatio="none"
              viewBox="0 0 400 160"
            >
              <line stroke="#dfe3e7" strokeWidth="1" x1="0" x2="400" y1="140" y2="140" />
              <line
                stroke="#dfe3e7"
                strokeDasharray="4 4"
                x1="0"
                x2="400"
                y1="90"
                y2="90"
              />
              <line
                stroke="#dfe3e7"
                strokeDasharray="4 4"
                x1="0"
                x2="400"
                y1="40"
                y2="40"
              />
              <path
                d="M 10 140 C 90 140, 110 135, 150 95 C 190 55, 210 20, 240 20 C 270 20, 290 55, 330 95 C 370 135, 380 140, 395 140 Z"
                fill="currentColor"
                fillOpacity="0.12"
              />
              <path
                d="M 10 140 C 90 140, 110 135, 150 95 C 190 55, 210 20, 240 20 C 270 20, 290 55, 330 95 C 370 135, 380 140, 395 140"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="3"
              />
              <circle cx="240" cy="20" fill="#0059bb" r="5" />
            </svg>
            <div className="absolute top-2 left-[58%] text-[11px] font-semibold text-blue-700 dark:text-[#A8C7FA] bg-[#D3E3FD]/60 dark:bg-[#1A2E4D] px-2.5 py-0.5 rounded-full border-none">
              {t('peakScore')}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 pt-2 text-center text-xs">
            <div className="p-3 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] border-none">
              <span className="font-semibold text-red-700 dark:text-[#F28B82] block">{t('gradeFLabel')}</span>
              <span className="font-medium text-gray-500 dark:text-[#8E918F]">{t('gradeFValue')}</span>
            </div>
            <div className="p-3 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] border-none">
              <span className="font-semibold text-amber-700 dark:text-[#FFB784] block">{t('gradeCLabel')}</span>
              <span className="font-medium text-gray-500 dark:text-[#8E918F]">{t('gradeCValue')}</span>
            </div>
            <div className="p-3 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] border-none">
              <span className="font-semibold text-blue-600 dark:text-[#A8C7FA] block">{t('gradeBLabel')}</span>
              <span className="font-medium text-gray-500 dark:text-[#8E918F]">{t('gradeBValue')}</span>
            </div>
            <div className="p-3 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] border-none">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 block">{t('gradeALabel')}</span>
              <span className="font-medium text-gray-500 dark:text-[#8E918F]">{t('gradeAValue')}</span>
            </div>
          </div>
        </div>

        {/* Class Settings Configuration */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#1E1F20] border-none shadow-sm dark:shadow-none flex flex-col justify-between gap-5">
          <h3 className="font-semibold text-base text-gray-900 dark:text-[#E3E3E3]">
            {t('permissionsTitle')}
          </h3>

          <div className="flex flex-col gap-4 text-xs">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-[#C4C7C5] mb-1.5">
                {t('enrollmentCodeLabel')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={enrollmentKey}
                  className="font-mono bg-[#F0F4F8] dark:bg-[#131314] px-4 py-2.5 rounded-full text-gray-900 dark:text-[#E3E3E3] flex-1 font-semibold border-none outline-none"
                />
                <button
                  type="button"
                  onClick={handleGenerateNewKey}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] hover:bg-gray-100 dark:hover:bg-[#282A2C] transition-colors cursor-pointer border-none bg-transparent"
                >
                  {t('generateNewCodeBtn')}
                </button>
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-3">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allowStudentPosts}
                  onChange={(e) => setAllowStudentPosts(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-gray-800 dark:text-[#C4C7C5] font-medium">
                  {t('allowStudentPostsLabel')}
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={enableSocraticAi}
                  onChange={(e) => setEnableSocraticAi(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-gray-800 dark:text-[#C4C7C5] font-medium">
                  {t('enableSocraticAiLabel')}
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allowViewGpaStats}
                  onChange={(e) => setAllowViewGpaStats(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
                />
                <span className="text-gray-800 dark:text-[#C4C7C5] font-medium">
                  {t('allowViewGpaStatsLabel')}
                </span>
              </label>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleSaveSettings}
              className="w-full py-2.5 rounded-full bg-[#D3E3FD] dark:bg-[#A8C7FA] text-[#041E49] dark:text-[#062E6F] hover:brightness-95 font-semibold text-xs shadow-xs transition-all cursor-pointer border-none"
            >
              {t('saveClassSettingsBtn')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

