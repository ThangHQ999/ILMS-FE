'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  useSecuritySettings,
  useUpdatePrivacy,
} from '../../hooks/useSettings';
import { ChangePasswordModal } from '../modals/ChangePasswordModal';
import { CustomSelect, ErrorState } from '@/components/shared';

interface SecurityTabProps {
  onSuccessToast: () => void;
}

export function SecurityTab({ onSuccessToast }: SecurityTabProps) {
  const t = useTranslations('settings');
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const { data: security, isLoading, error, refetch } = useSecuritySettings();
  const updatePrivacyMutation = useUpdatePrivacy(onSuccessToast);

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white dark:bg-[#1E1F20] p-6 rounded-3xl border-none shadow-[0_1px_3px_rgba(0,0,0,0.06),_0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none flex flex-col gap-5">
        <div className="flex flex-col">
          <h2 className="text-lg font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">
            {t('securityHeaderTitle')}
          </h2>
          <p className="text-xs text-[#747775] dark:text-[#C4C7C5]">
            {t('securityHeaderSubtitle')}
          </p>
        </div>

        {/* Account Password Management */}
        <div className="p-4 rounded-2xl bg-[#F0F4F9] dark:bg-[#282A2C] border-none flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#D3E3FD] text-[#041E49] dark:bg-[#162B4D] dark:text-[#A8C7FA] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[26px]">key</span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">
                {t('lblAccountPassword')}
              </span>
              <span className="text-xs text-[#747775] dark:text-[#C4C7C5]">
                {t('hintPasswordUpdated')}
              </span>
            </div>
          </div>
          <button
            onClick={() => setIsChangePasswordOpen(true)}
            className="px-5 py-2.5 rounded-full bg-[#D3E3FD] hover:bg-[#B9D0F9] text-[#041E49] dark:bg-[#A8C7FA] dark:hover:bg-[#8AB4F8] dark:text-[#062E6F] text-xs font-medium transition-colors border-none shadow-none cursor-pointer self-start sm:self-auto"
            type="button"
          >
            {t('btnChangePassword')}
          </button>
        </div>

        {/* Privacy Controls */}
        <div className="pt-4 border-t border-[#F0F4F9] dark:border-[#282A2C] flex flex-col gap-4">
          <h3 className="text-sm font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">
            {t('privacyTitle')}
          </h3>
          {!security ? (
            isLoading ? (
              <div className="h-8 w-8 self-center animate-spin rounded-full border-2 border-[#0B57D0] dark:border-[#A8C7FA] border-t-transparent" />
            ) : (
              <ErrorState error={error} onRetry={() => void refetch()} />
            )
          ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CustomSelect
              label={t('lblScoreVisibility')}
              value={security.privacy.scoreVisibility}
              onChange={(val) =>
                updatePrivacyMutation.mutate({
                  scoreVisibility: val as 'classmates_only' | 'public' | 'private',
                })
              }
              options={[
                { value: 'classmates_only', label: t('optClassmatesOnly'), icon: 'groups' },
                { value: 'public', label: t('optPublic'), icon: 'public' },
                { value: 'private', label: t('optPrivate'), icon: 'lock' },
              ]}
            />

            <div className="p-4 rounded-2xl bg-[#F0F4F9] dark:bg-[#282A2C] border-none flex items-center justify-between">
              <div className="flex flex-col pr-2">
                <span className="text-xs font-bold text-[#1F1F1F] dark:text-[#E3E3E3]">
                  {t('searchableByEmailTitle')}
                </span>
                <span className="text-[11px] text-[#747775] dark:text-[#C4C7C5]">
                  {t('searchableByEmailDesc')}
                </span>
              </div>
              <input
                type="checkbox"
                checked={security.privacy.searchableByEmail}
                onChange={() =>
                  updatePrivacyMutation.mutate({
                    searchableByEmail: !security.privacy.searchableByEmail,
                  })
                }
                className="w-4 h-4 accent-[#0B57D0] dark:accent-[#A8C7FA] cursor-pointer"
              />
            </div>
          </div>
          )}
        </div>
      </div>

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
        onSuccess={() => {
          setIsChangePasswordOpen(false);
          onSuccessToast();
        }}
      />
    </div>
  );
}
