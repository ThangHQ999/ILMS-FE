'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { DashboardSidebar } from '@/features/dashboard/components/DashboardSidebar';
import { DashboardHeader } from '@/features/dashboard/components/DashboardHeader';
import { CustomSelect, ErrorState } from '@/components/shared';
import { toast } from '@/components/ui/sonner';
import { uploadImage } from '@/lib/upload';
import { getUserFriendlyErrorMessage } from '@/lib/error-utils';
import { AVAILABLE_MAJORS, DEFAULT_ACADEMIC_YEAR } from '../constants';
import {
  buildClassFormSchema,
  type ClassFormValues,
  type ClassItem,
} from '../schemas/class.schema';
import { useClassDetail } from '../hooks/useClassDetail';
import {
  extractDateInputValue,
  getTodayIsoDate,
} from '../utils/classSchedule.utils';
import { ClassCardItem } from './ClassCardItem';

interface EditClassPageViewProps {
  classId: string;
  userFullName?: string;
}

export function EditClassPageView({
  classId,
  userFullName,
}: EditClassPageViewProps) {
  const router = useRouter();
  const t = useTranslations('classes');
  const tCreate = useTranslations('classes.createPage');
  const tEdit = useTranslations('classes.editPage');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    data: detailData,
    isLoading,
    isError,
    refetch,
    updateClassMutation,
  } = useClassDetail(classId, 'settings');
  const classInfo = detailData?.classInfo;

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const initialStartDate = extractDateInputValue(classInfo?.startAt);
  const enrolledCount = classInfo?.enrolledCount ?? 0;

  const formSchema = useMemo(
    () =>
      buildClassFormSchema({
        allowPastStartDate: true,
        initialStartAt: initialStartDate,
        minCapacity: enrolledCount,
      }),
    [initialStartDate, enrolledCount]
  );

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<ClassFormValues>({
    resolver: zodResolver(formSchema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      name: '',
      title: '',
      description: '',
      academicYear: DEFAULT_ACADEMIC_YEAR,
      major: AVAILABLE_MAJORS[0],
      maxCapacity: 60,
      visibility: 'PUBLIC',
      requireApproval: true,
      isCodeActive: true,
      backgroundUrl: '',
      startAt: '',
      endAt: '',
      schedules: [],
    },
  });

  useEffect(() => {
    if (!classInfo) return;
    reset({
      name: classInfo.name || '',
      title: classInfo.title || classInfo.name || '',
      description: classInfo.description || '',
      academicYear: classInfo.academicYear || DEFAULT_ACADEMIC_YEAR,
      major: classInfo.major || AVAILABLE_MAJORS[0],
      maxCapacity: classInfo.maxCapacity ?? classInfo.maxStudents ?? 60,
      visibility: classInfo.visibility ?? 'PUBLIC',
      requireApproval:
        classInfo.visibility === 'PRIVATE' ? true : Boolean(classInfo.requireApproval ?? true),
      isCodeActive: classInfo.isCodeActive !== false && !classInfo.isCodeClosed,
      backgroundUrl: classInfo.backgroundUrl || '',
      startAt: extractDateInputValue(classInfo.startAt),
      endAt: extractDateInputValue(classInfo.endAt),
      schedules: [],
    });
  }, [classInfo, reset]);

  const watched = watch();
  const isPrivateVisibility = watched.visibility === 'PRIVATE';
  const backgroundUrl = watched.backgroundUrl || '';
  const startAt = watched.startAt || '';
  const todayIso = getTodayIsoDate();

  useEffect(() => {
    if (isPrivateVisibility && !watched.requireApproval) {
      setValue('requireApproval', true);
    }
  }, [isPrivateVisibility, watched.requireApproval, setValue]);

  const resolveFieldError = (msg?: string): string | undefined => {
    if (!msg) return undefined;
    if (msg === 'classes.validation.maxCapacityBelowEnrolled') {
      return t('validation.maxCapacityBelowEnrolled', { count: enrolledCount });
    }
    if (msg.startsWith('classes.')) {
      return t(msg.slice('classes.'.length) as Parameters<typeof t>[0]);
    }
    return msg;
  };

  const watchedName = watched.name?.trim() || '';
  const watchedTitle = watched.title?.trim() || '';
  const watchedDescription = watched.description?.trim() || '';
  const watchedAcademicYear = watched.academicYear?.trim() || '';
  const watchedMajor = watched.major?.trim() || '';
  const watchedMaxCapacity = watched.maxCapacity;
  const watchedVisibility = watched.visibility;
  const watchedRequireApproval = watched.requireApproval;
  const watchedIsCodeActive = watched.isCodeActive;

  const previewClassItem = useMemo<ClassItem>(
    () => ({
      id: classInfo?.id || classId,
      name: watchedName || classInfo?.name || 'D21CNPM01',
      classCode: watchedName || classInfo?.classCode || classInfo?.name || 'D21CNPM01',
      title: watchedTitle || classInfo?.title || tCreate('previewDefaultTitle'),
      description: watchedDescription,
      academicYear: watchedAcademicYear || DEFAULT_ACADEMIC_YEAR,
      semester: watchedAcademicYear || DEFAULT_ACADEMIC_YEAR,
      major: watchedMajor || AVAILABLE_MAJORS[0],
      maxStudents: Number(watchedMaxCapacity) || 60,
      maxCapacity: Number(watchedMaxCapacity) || 60,
      enrolledCount,
      enrollmentKey: classInfo?.enrollmentKey || classInfo?.classCode || watchedName || 'D21CNPM01',
      backgroundUrl: backgroundUrl || undefined,
      visibility: watchedVisibility ?? 'PUBLIC',
      requireApproval: Boolean(watchedRequireApproval),
      isCodeActive: Boolean(watchedIsCodeActive),
      isCodeClosed: !watchedIsCodeActive,
      status: classInfo?.status ?? 'ACTIVE',
      teachingRole: classInfo?.teachingRole ?? 'OWNER',
      instructor: classInfo?.instructor ?? {
        fullName: userFullName || tCreate('scheduleDefaultTeacher'),
      },
      schedule: classInfo?.schedule,
    }),
    [
      watchedName,
      watchedTitle,
      watchedDescription,
      watchedAcademicYear,
      watchedMajor,
      watchedMaxCapacity,
      watchedVisibility,
      watchedRequireApproval,
      watchedIsCodeActive,
      backgroundUrl,
      classInfo,
      classId,
      enrolledCount,
      userFullName,
      tCreate,
    ]
  );

  useEffect(() => {
    if (!isPreviewOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsPreviewOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPreviewOpen]);

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setIsUploadingImage(true);
    try {
      const uploaded = await uploadImage(file, 'ilms/classes');
      setValue('backgroundUrl', uploaded.url, { shouldDirty: true });
      setUploadedFileName(uploaded.originalFilename || file.name);
    } catch (err: unknown) {
      setUploadError(getUserFriendlyErrorMessage(err, tCreate('uploadFailed')));
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveBackground = () => {
    setValue('backgroundUrl', '', { shouldDirty: true });
    setUploadedFileName('');
    setUploadError(null);
  };

  const onSubmit = async (values: ClassFormValues) => {
    setApiError(null);
    try {
      await updateClassMutation.mutateAsync({
        name: values.name.trim(),
        title: values.title.trim(),
        description: values.description?.trim() ?? '',
        academicYear: values.academicYear.trim(),
        major: values.major.trim(),
        maxCapacity: Number(values.maxCapacity) || 60,
        maxStudents: Number(values.maxCapacity) || 60,
        visibility: values.visibility,
        requireApproval:
          values.visibility === 'PRIVATE' ? true : values.requireApproval,
        isCodeActive: values.isCodeActive,
        backgroundUrl: values.backgroundUrl || undefined,
        thumbnailUrl: values.backgroundUrl || undefined,
        startAt: values.startAt ? `${values.startAt}T07:00:00` : undefined,
        endAt: values.endAt ? `${values.endAt}T18:00:00` : undefined,
      });
      toast.success(tEdit('saveSuccessToast'));
      router.push(`/classes/${classId}?tab=settings`);
    } catch (err: unknown) {
      setApiError(getUserFriendlyErrorMessage(err, tEdit('errorUpdateApi')));
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F4F8] dark:bg-[#0B0F19] text-gray-900 dark:text-[#E3E3E3] flex flex-col font-sans transition-colors duration-200">
      <DashboardSidebar
        isFocus={false}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        workspaceMode="faculty"
      />

      <DashboardHeader
        isFocus={false}
        showFocusMode={false}
        showRoleSwitcher={false}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleMode={() => {}}
        userFullName={userFullName}
        title={tEdit('breadcrumbTitle')}
      />

      <main
        className={`flex-1 transition-all duration-300 ${
          isSidebarCollapsed ? 'pl-[72px]' : 'pl-64'
        }`}
      >
        <div className="pt-20 pb-16 px-4 sm:px-8 max-w-7xl w-full mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <Link
                href={`/classes/${classId}?tab=settings`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-900 dark:text-[#8E918F] dark:hover:text-[#E3E3E3] transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                <span>{tEdit('backToClass')}</span>
              </Link>
              <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 dark:text-[#E3E3E3] tracking-tight">
                {tEdit('heading')}
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-[#8E918F]">
                {tEdit('subheading')}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsPreviewOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-slate-100 dark:bg-[#1E1F20] dark:hover:bg-[#282A2C] text-gray-800 dark:text-[#E3E3E3] border border-slate-200 dark:border-[#3c4043] text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <span className="material-symbols-outlined text-[18px] text-[#0B57D0] dark:text-[#A8C7FA]">
                visibility
              </span>
              <span>{tCreate('previewTitle')}</span>
            </button>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" role="status">
              <div className="lg:col-span-5 space-y-5">
                <div className="h-60 rounded-3xl bg-white dark:bg-[#1E1F20] animate-pulse" />
                <div className="h-72 rounded-3xl bg-white dark:bg-[#1E1F20] animate-pulse" />
              </div>
              <div className="lg:col-span-7">
                <div className="h-[460px] rounded-3xl bg-white dark:bg-[#1E1F20] animate-pulse" />
              </div>
            </div>
          ) : isError || !classInfo ? (
            <div className="bg-white dark:bg-[#1E1F20] rounded-3xl p-8">
              <ErrorState title={tEdit('loadError')} onRetry={() => void refetch()} />
            </div>
          ) : (
            <>
              {apiError && (
                <div className="p-4 rounded-2xl bg-red-50 dark:bg-[#3C1919] text-[#B3261E] dark:text-[#FFB4AB] text-xs sm:text-sm flex items-start gap-2.5 border border-red-200 dark:border-[#93000A]/60">
                  <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">
                    error
                  </span>
                  <span className="font-medium leading-relaxed">{apiError}</span>
                </div>
              )}

              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
              >
                {/* LEFT COLUMN */}
                <div className="lg:col-span-5 space-y-5">
                  <section className="bg-white dark:bg-[#1E1F20] rounded-3xl p-6 shadow-sm dark:shadow-none space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-gray-900 dark:text-[#E3E3E3] flex items-center gap-2">
                        <span className="material-symbols-outlined text-[18px] text-[#0B57D0] dark:text-[#A8C7FA]">
                          wallpaper
                        </span>
                        <span>{tCreate('sectionBackground')}</span>
                      </h2>
                      <span className="text-[11px] text-gray-400 dark:text-[#8E918F]">
                        {tCreate('backgroundHint')}
                      </span>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageFileChange}
                      className="hidden"
                    />

                    {backgroundUrl ? (
                      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-[#333537] h-44">
                        <img
                          src={backgroundUrl}
                          alt={uploadedFileName || 'Class background'}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end justify-between p-4">
                          <span className="text-xs text-white font-medium truncate max-w-[55%]">
                            {uploadedFileName || tCreate('uploadedLabel')}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              disabled={isUploadingImage}
                              className="px-3 py-1.5 rounded-full bg-white/90 hover:bg-white text-gray-900 text-xs font-semibold border-none cursor-pointer transition-colors"
                            >
                              {tCreate('changeBgBtn')}
                            </button>
                            <button
                              type="button"
                              onClick={handleRemoveBackground}
                              className="px-3 py-1.5 rounded-full bg-red-600/90 hover:bg-red-600 text-white text-xs font-semibold border-none cursor-pointer transition-colors"
                            >
                              {tCreate('removeBgBtn')}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploadingImage}
                        className="w-full rounded-2xl border-2 border-dashed border-slate-300 dark:border-[#3c4043] bg-[#F8FAFD] dark:bg-[#131314] hover:border-[#0B57D0] dark:hover:border-[#A8C7FA] p-6 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {isUploadingImage ? (
                          <>
                            <div className="w-6 h-6 animate-spin rounded-full border-2 border-[#0B57D0] dark:border-[#A8C7FA] border-t-transparent" />
                            <span className="text-xs font-semibold text-gray-700 dark:text-[#C4C7C5]">
                              {tCreate('uploadingLabel')}
                            </span>
                          </>
                        ) : (
                          <>
                            <div className="w-10 h-10 rounded-full bg-[#D3E3FD] dark:bg-[#162B4D] text-[#041E49] dark:text-[#A8C7FA] flex items-center justify-center">
                              <span className="material-symbols-outlined text-[20px]">cloud_upload</span>
                            </div>
                            <span className="text-xs sm:text-sm font-semibold text-gray-800 dark:text-[#E3E3E3]">
                              {tCreate('uploadCta')}
                            </span>
                            <span className="text-[11px] text-gray-500 dark:text-[#8E918F]">
                              {tCreate('uploadSubtext')}
                            </span>
                          </>
                        )}
                      </button>
                    )}

                    {uploadError && (
                      <p className="text-xs text-[#B3261E] dark:text-[#FFB4AB] font-medium">
                        {uploadError}
                      </p>
                    )}
                  </section>

                  <section className="bg-white dark:bg-[#1E1F20] rounded-3xl p-6 shadow-sm dark:shadow-none space-y-4">
                    <h2 className="text-sm font-bold text-gray-900 dark:text-[#E3E3E3] flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-[#0B57D0] dark:text-[#A8C7FA]">
                        tune
                      </span>
                      <span>{tCreate('sectionSettings')}</span>
                    </h2>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] mb-1.5">
                        {tCreate('visibilityLabel')}
                      </label>
                      <Controller
                        name="visibility"
                        control={control}
                        render={({ field }) => (
                          <CustomSelect<'PUBLIC' | 'PRIVATE'>
                            value={field.value ?? 'PUBLIC'}
                            onChange={field.onChange}
                            options={[
                              { value: 'PUBLIC', label: tCreate('visibilityPublic') },
                              { value: 'PRIVATE', label: tCreate('visibilityPrivate') },
                            ]}
                            triggerClassName="bg-[#F0F4F8] dark:bg-[#131314] border-none rounded-2xl h-11"
                          />
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] mb-1.5">
                          {tCreate('startDateLabel')}
                        </label>
                        <input
                          type="date"
                          {...register('startAt', {
                            onChange: () => {
                              void trigger(['startAt', 'endAt']);
                            },
                          })}
                          className={`w-full h-11 px-4 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] text-xs sm:text-sm text-gray-900 dark:text-[#E3E3E3] border outline-none transition-all ${
                            errors.startAt
                              ? 'border-[#B3261E] dark:border-[#FFB4AB] ring-2 ring-[#B3261E]/25'
                              : 'border-transparent focus:ring-2 focus:ring-[#0B57D0]/40 dark:focus:ring-[#A8C7FA]/40'
                          }`}
                        />
                        {errors.startAt && (
                          <p className="mt-1 text-[11px] text-[#B3261E] dark:text-[#FFB4AB]">
                            {resolveFieldError(errors.startAt.message)}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] mb-1.5">
                          {tCreate('endDateLabel')}
                        </label>
                        <input
                          type="date"
                          min={startAt || todayIso}
                          {...register('endAt', {
                            onChange: () => {
                              void trigger(['startAt', 'endAt']);
                            },
                          })}
                          className={`w-full h-11 px-4 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] text-xs sm:text-sm text-gray-900 dark:text-[#E3E3E3] border outline-none transition-all ${
                            errors.endAt
                              ? 'border-[#B3261E] dark:border-[#FFB4AB] ring-2 ring-[#B3261E]/25'
                              : 'border-transparent focus:ring-2 focus:ring-[#0B57D0]/40 dark:focus:ring-[#A8C7FA]/40'
                          }`}
                        />
                        {errors.endAt && (
                          <p className="mt-1 text-[11px] text-[#B3261E] dark:text-[#FFB4AB]">
                            {resolveFieldError(errors.endAt.message)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3 pt-1">
                      <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] cursor-pointer">
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold text-gray-900 dark:text-[#E3E3E3]">
                            {tCreate('isCodeActiveLabel')}
                          </span>
                          <span className="text-[11px] text-gray-500 dark:text-[#8E918F]">
                            {tCreate('isCodeActiveHint')}
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          {...register('isCodeActive')}
                          className="w-4 h-4 accent-[#0B57D0]"
                        />
                      </label>

                      <label
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] ${
                          isPrivateVisibility ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer'
                        }`}
                      >
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold text-gray-900 dark:text-[#E3E3E3]">
                            {tCreate('requireApprovalLabel')}
                          </span>
                          <span className="text-[11px] text-gray-500 dark:text-[#8E918F]">
                            {isPrivateVisibility
                              ? tCreate('requireApprovalPrivateHint')
                              : tCreate('requireApprovalHint')}
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          disabled={isPrivateVisibility}
                          {...register('requireApproval')}
                          className="w-4 h-4 accent-[#0B57D0] disabled:cursor-not-allowed"
                        />
                      </label>
                    </div>
                  </section>
                </div>

                {/* RIGHT COLUMN */}
                <div className="lg:col-span-7 space-y-5">
                  <section className="bg-white dark:bg-[#1E1F20] rounded-3xl p-6 sm:p-7 shadow-sm dark:shadow-none space-y-5">
                    <h2 className="text-sm font-bold text-gray-900 dark:text-[#E3E3E3] flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-[#0B57D0] dark:text-[#A8C7FA]">
                        school
                      </span>
                      <span>{tCreate('sectionBasic')}</span>
                    </h2>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] mb-1.5">
                        {t('fieldTitle')} <span className="text-[#B3261E] dark:text-[#FFB4AB]">*</span>
                      </label>
                      <input
                        type="text"
                        {...register('title')}
                        placeholder={t('fieldTitlePlaceholder')}
                        className={`w-full h-11 px-4 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] text-xs sm:text-sm text-gray-900 dark:text-[#E3E3E3] placeholder:text-gray-400 dark:placeholder:text-[#8E918F] border outline-none transition-all ${
                          errors.title
                            ? 'border-[#B3261E] dark:border-[#FFB4AB] ring-2 ring-[#B3261E]/25'
                            : 'border-transparent focus:ring-2 focus:ring-[#0B57D0]/40 dark:focus:ring-[#A8C7FA]/40'
                        }`}
                      />
                      {errors.title && (
                        <p className="mt-1 text-[11px] text-[#B3261E] dark:text-[#FFB4AB]">
                          {resolveFieldError(errors.title.message)}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] mb-1.5">
                          {t('fieldName')} <span className="text-[#B3261E] dark:text-[#FFB4AB]">*</span>
                        </label>
                        <input
                          type="text"
                          {...register('name')}
                          placeholder={t('fieldNamePlaceholder')}
                          className={`w-full h-11 px-4 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] text-xs sm:text-sm text-gray-900 dark:text-[#E3E3E3] placeholder:text-gray-400 dark:placeholder:text-[#8E918F] border outline-none font-mono transition-all ${
                            errors.name
                              ? 'border-[#B3261E] dark:border-[#FFB4AB] ring-2 ring-[#B3261E]/25'
                              : 'border-transparent focus:ring-2 focus:ring-[#0B57D0]/40 dark:focus:ring-[#A8C7FA]/40'
                          }`}
                        />
                        {errors.name && (
                          <p className="mt-1 text-[11px] text-[#B3261E] dark:text-[#FFB4AB]">
                            {resolveFieldError(errors.name.message)}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] mb-1.5">
                          {t('fieldAcademicYear')}
                        </label>
                        <input
                          type="text"
                          {...register('academicYear')}
                          placeholder="2026-2027"
                          className={`w-full h-11 px-4 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] text-xs sm:text-sm text-gray-900 dark:text-[#E3E3E3] border outline-none transition-all ${
                            errors.academicYear
                              ? 'border-[#B3261E] dark:border-[#FFB4AB] ring-2 ring-[#B3261E]/25'
                              : 'border-transparent focus:ring-2 focus:ring-[#0B57D0]/40 dark:focus:ring-[#A8C7FA]/40'
                          }`}
                        />
                        {errors.academicYear && (
                          <p className="mt-1 text-[11px] text-[#B3261E] dark:text-[#FFB4AB]">
                            {resolveFieldError(errors.academicYear.message)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] mb-1.5">
                          {t('fieldMajor')}
                        </label>
                        <input
                          type="text"
                          list="edit-class-majors-list"
                          {...register('major')}
                          className={`w-full h-11 px-4 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] text-xs sm:text-sm text-gray-900 dark:text-[#E3E3E3] placeholder:text-gray-400 dark:placeholder:text-[#8E918F] border outline-none transition-all ${
                            errors.major
                              ? 'border-[#B3261E] dark:border-[#FFB4AB] ring-2 ring-[#B3261E]/25'
                              : 'border-transparent focus:ring-2 focus:ring-[#0B57D0]/40 dark:focus:ring-[#A8C7FA]/40'
                          }`}
                        />
                        <datalist id="edit-class-majors-list">
                          {AVAILABLE_MAJORS.map((m) => (
                            <option key={m} value={m} />
                          ))}
                        </datalist>
                        {errors.major && (
                          <p className="mt-1 text-[11px] text-[#B3261E] dark:text-[#FFB4AB]">
                            {resolveFieldError(errors.major.message)}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] mb-1.5">
                          {t('fieldMaxStudents')}
                        </label>
                        <input
                          type="number"
                          min={Math.max(1, enrolledCount)}
                          max={500}
                          {...register('maxCapacity', { valueAsNumber: true })}
                          className={`w-full h-11 px-4 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] text-xs sm:text-sm text-gray-900 dark:text-[#E3E3E3] border outline-none transition-all ${
                            errors.maxCapacity
                              ? 'border-[#B3261E] dark:border-[#FFB4AB] ring-2 ring-[#B3261E]/25'
                              : 'border-transparent focus:ring-2 focus:ring-[#0B57D0]/40 dark:focus:ring-[#A8C7FA]/40'
                          }`}
                        />
                        {errors.maxCapacity && (
                          <p className="mt-1 text-[11px] text-[#B3261E] dark:text-[#FFB4AB]">
                            {resolveFieldError(errors.maxCapacity.message)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] mb-1.5">
                        {t('fieldDescription')}
                      </label>
                      <textarea
                        rows={5}
                        {...register('description')}
                        placeholder={t('fieldDescriptionPlaceholder')}
                        className={`w-full p-4 rounded-2xl bg-[#F0F4F8] dark:bg-[#131314] text-xs sm:text-sm text-gray-900 dark:text-[#E3E3E3] placeholder:text-gray-400 dark:placeholder:text-[#8E918F] border outline-none resize-none transition-all ${
                          errors.description
                            ? 'border-[#B3261E] dark:border-[#FFB4AB] ring-2 ring-[#B3261E]/25'
                            : 'border-transparent focus:ring-2 focus:ring-[#0B57D0]/40 dark:focus:ring-[#A8C7FA]/40'
                        }`}
                      />
                      {errors.description && (
                        <p className="mt-1 text-[11px] text-[#B3261E] dark:text-[#FFB4AB]">
                          {resolveFieldError(errors.description.message)}
                        </p>
                      )}
                    </div>
                  </section>

                  <div className="flex items-center justify-end gap-3">
                    <Link
                      href={`/classes/${classId}?tab=settings`}
                      className="px-5 py-2.5 rounded-full bg-white hover:bg-slate-100 dark:bg-[#1E1F20] dark:hover:bg-[#282A2C] text-gray-700 dark:text-[#E3E3E3] text-xs sm:text-sm font-semibold transition-colors"
                    >
                      {t('btnCancel')}
                    </Link>
                    <button
                      type="submit"
                      disabled={updateClassMutation.isPending || isUploadingImage}
                      className="px-6 py-2.5 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] dark:bg-[#A8C7FA] dark:hover:bg-[#b9d5fb] text-white dark:text-[#062E6F] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer border-none disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {updateClassMutation.isPending && (
                        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      )}
                      <span>
                        {updateClassMutation.isPending ? tEdit('savingBtn') : tEdit('saveBtn')}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            </>
          )}
        </div>
      </main>

      {/* Preview Class Card Modal matching Class List Card */}
      {isPreviewOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setIsPreviewOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-edit-class-card-title"
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-[#F0F4F8] dark:bg-[#131314] border border-slate-200 dark:border-[#3c4043] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3
                id="preview-edit-class-card-title"
                className="text-sm font-bold text-gray-900 dark:text-[#E3E3E3] flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px] text-[#0B57D0] dark:text-[#A8C7FA]">
                  visibility
                </span>
                <span>{tCreate('previewTitle')}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                aria-label={t('btnCancel')}
                className="p-1.5 rounded-full text-gray-500 hover:bg-white dark:hover:bg-[#282A2C] border-none bg-transparent cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="pointer-events-none select-none">
              <ClassCardItem
                item={previewClassItem}
                workspaceMode="faculty"
                viewMode="grid"
                onArchiveClick={() => {}}
                isCopied={false}
                onCopyCode={() => {}}
                isPreview
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
