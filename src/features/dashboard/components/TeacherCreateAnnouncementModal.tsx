'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { z } from 'zod';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CustomSelect } from '@/components/shared';
import { postClassAnnouncement } from '@/features/classes';
import { getTeachingClasses } from '../services/teaching-classes.service';

export const createAnnouncementFormSchema = z.object({
  classId: z.string().min(1, 'Vui lòng chọn lớp học mục tiêu'),
  title: z
    .string()
    .min(3, 'Tiêu đề thông báo phải có ít nhất 3 ký tự')
    .max(200, 'Tiêu đề không được vượt quá 200 ký tự'),
  content: z
    .string()
    .min(5, 'Nội dung thông báo phải có ít nhất 5 ký tự'),
});

export type CreateAnnouncementFormValues = z.infer<typeof createAnnouncementFormSchema>;

export interface TeacherCreateAnnouncementModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultClassId?: string;
  onSuccess?: (message: string) => void;
}

const DEFAULT_ANNOUNCEMENT_TITLE = '';
const DEFAULT_ANNOUNCEMENT_CONTENT = '';

export function TeacherCreateAnnouncementModal({
  isOpen,
  onClose,
  defaultClassId = '',
  onSuccess,
}: TeacherCreateAnnouncementModalProps) {
  const queryClient = useQueryClient();
  // Only classes the user runs: a student cannot post to a class they study in.
  const classes = useQuery({ queryKey: ['dashboard', 'announcement-classes'], queryFn: getTeachingClasses, enabled: isOpen });

  const [classId, setClassId] = useState<string>(defaultClassId);
  const [title, setTitle] = useState<string>(DEFAULT_ANNOUNCEMENT_TITLE);
  const [content, setContent] = useState<string>(DEFAULT_ANNOUNCEMENT_CONTENT);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof CreateAnnouncementFormValues, string>>>({});

  const availableClassOptions = useMemo(() => classes.data ?? [], [classes.data]);

  useEffect(() => {
    if (isOpen && availableClassOptions.length > 0) {
      const match = availableClassOptions.find((c) => c.id === defaultClassId);
      if (match) {
        setClassId(match.id);
      } else if (availableClassOptions[0]) {
        setClassId(availableClassOptions[0].id);
      }
    }
  }, [isOpen, availableClassOptions, defaultClassId]);

  const createMutation = useMutation({
    mutationFn: async (data: { classId: string; title: string; content: string }) => {
      // Backend REST Endpoint: POST /api/v1/classes/class/{classId}/Announcements
      return postClassAnnouncement(data.classId, {
        title: data.title,
        content: data.content,
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['class-detail', variables.classId] });
      queryClient.invalidateQueries({ queryKey: ['classes'] });
    },
  });

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parseResult = createAnnouncementFormSchema.safeParse({
      classId,
      title,
      content,
    });

    if (!parseResult.success) {
      const fieldErrors: Partial<Record<keyof CreateAnnouncementFormValues, string>> = {};
      for (const issue of parseResult.error.issues) {
        const fieldName = issue.path[0] as keyof CreateAnnouncementFormValues;
        if (!fieldErrors[fieldName]) {
          fieldErrors[fieldName] = issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setSubmitError(null);

    const selectedOption = availableClassOptions.find((c) => c.id === classId);
    const targetLabel = selectedOption?.code || classId;

    try {
      await createMutation.mutateAsync({
        classId,
        title,
        content,
      });
      setTitle(DEFAULT_ANNOUNCEMENT_TITLE);
      setContent(DEFAULT_ANNOUNCEMENT_CONTENT);
      onClose();
      onSuccess?.(`Đã đăng thông báo cho lớp ${targetLabel} thành công!`);
    } catch (failure) {
      // Nothing was posted: keep what was typed and say why.
      setSubmitError(failure instanceof Error ? failure.message : 'Chưa đăng được thông báo.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative bg-white dark:bg-[#1E1F20] w-full max-w-lg rounded-3xl overflow-hidden flex flex-col z-10 shadow-2xl border border-gray-200 dark:border-[#282A2C] transition-transform duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-5 flex items-center justify-between bg-gray-50 dark:bg-[#282A2C]/40 border-b border-gray-100 dark:border-transparent">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-[#A8C7FA]/10 flex items-center justify-center text-[#0B57D0] dark:text-[#A8C7FA]">
              <span className="material-symbols-outlined text-[20px]">campaign</span>
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-[#E3E3E3] font-sans">
                Tạo thông báo mới
              </h3>
              <p className="text-xs text-gray-500 dark:text-[#C4C7C5] mt-0.5 font-sans">
                Gửi thông báo lớp học theo chuẩn MD3 Tonal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:text-[#C4C7C5] dark:hover:text-[#E3E3E3] dark:hover:bg-[#282A2C] rounded-full p-2 transition-colors flex items-center justify-center border-none cursor-pointer"
            title="Đóng"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 font-sans">
          {/* Target Class Select */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] mb-2">
              Lớp học mục tiêu <span className="text-[#BA1A1A] dark:text-[#F28B82]">*</span>
            </label>
            <CustomSelect<string>
              value={classId}
              onChange={(val) => {
                setClassId(val);
                if (errors.classId) setErrors((prev) => ({ ...prev, classId: undefined }));
              }}
              options={availableClassOptions.map((opt) => ({
                value: opt.id,
                label: opt.label,
              }))}
              triggerClassName="bg-gray-100 dark:bg-[#282A2C] rounded-2xl border-none h-11"
            />
            {errors.classId && (
              <p className="text-xs text-red-500 mt-1">{errors.classId}</p>
            )}
          </div>

          {/* Announcement Title */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] mb-2">
              Tiêu đề thông báo <span className="text-[#BA1A1A] dark:text-[#F28B82]">*</span>
            </label>
            <input
              type="text"
              placeholder="Tiêu đề thông báo..."
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              className="w-full bg-gray-100 dark:bg-[#282A2C] text-gray-900 dark:text-[#E3E3E3] placeholder-gray-400 dark:placeholder-[#C4C7C5]/60 rounded-2xl px-4 py-3 text-sm focus:outline-none border border-transparent focus:border-[#0B57D0] dark:focus:border-[#A8C7FA] transition-colors"
            />
            {errors.title && (
              <p className="text-xs text-red-500 mt-1">{errors.title}</p>
            )}
          </div>

          {/* Announcement Content */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-[#C4C7C5] mb-2">
              Nội dung chi tiết <span className="text-[#BA1A1A] dark:text-[#F28B82]">*</span>
            </label>
            <textarea
              rows={5}
              placeholder="Nhập nội dung thông báo chi tiết gửi đến sinh viên trong lớp..."
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (errors.content) setErrors((prev) => ({ ...prev, content: undefined }));
              }}
              className="w-full bg-gray-100 dark:bg-[#282A2C] text-gray-900 dark:text-[#E3E3E3] placeholder-gray-400 dark:placeholder-[#C4C7C5]/60 rounded-2xl px-4 py-3 text-sm focus:outline-none resize-none leading-relaxed border border-transparent focus:border-[#0B57D0] dark:focus:border-[#A8C7FA] transition-colors"
            />
            {errors.content && (
              <p className="text-xs text-red-500 mt-1">{errors.content}</p>
            )}
          </div>

          {classes.isSuccess && availableClassOptions.length === 0 && (
            <p role="status" className="text-sm text-gray-700 dark:text-[#C4C7C5]">
              Bạn chưa làm giảng viên của lớp nào.{' '}
              <Link href="/classes/create" className="font-semibold text-[#0B57D0] dark:text-[#A8C7FA] underline">
                Tạo lớp học
              </Link>
            </p>
          )}
          {(submitError || classes.isError) && (
            <p role="alert" className="text-sm text-[#BA1A1A] dark:text-[#F28B82]">
              {submitError ?? 'Không tải được danh sách lớp.'}
            </p>
          )}

          {/* Modal Footer */}
          <div className="pt-3 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={createMutation.isPending}
              className="text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-[#C4C7C5] dark:hover:text-[#E3E3E3] dark:hover:bg-[#282A2C] px-5 py-2.5 rounded-full text-sm font-medium transition-colors border-none cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || availableClassOptions.length === 0}
              className="bg-[#D3E3FD] text-[#041E49] hover:bg-[#C2E7FF] dark:bg-[#A8C7FA] dark:hover:bg-[#A8C7FA]/90 dark:text-[#062E6F] px-6 py-2.5 rounded-full text-sm font-semibold transition-colors flex items-center gap-2 border-none cursor-pointer disabled:opacity-60"
            >
              {createMutation.isPending ? (
                <>
                  <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                  <span>Đang đăng...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">send</span>
                  <span>Đăng thông báo</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
