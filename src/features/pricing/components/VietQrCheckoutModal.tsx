'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import {
  useSubscribePlan,
  useCreatePaymentOrder,
  usePaymentOrderStatus,
  type PaymentOrderResponse,
} from '@/features/settings';

interface VietQrCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  planId?: string;
  planCode: string;
  planName: string;
  price: number;
  isYearly: boolean;
}

export function VietQrCheckoutModal({
  isOpen,
  onClose,
  planId,
  planCode,
  planName,
  price,
  isYearly,
}: VietQrCheckoutModalProps) {
  const t = useTranslations('pricing.modal');
  const [secondsRemaining, setSecondsRemaining] = useState<number>(14 * 60 + 59);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  // Only an order the server created is ever shown: money sent with any other code cannot be matched.
  const [orderData, setOrderData] = useState<PaymentOrderResponse | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const subscribeMutation = useSubscribePlan();
  const createOrderMutation = useCreatePaymentOrder();

  const activeOrderCode = orderData?.orderCode ?? null;
  const orderStatusQuery = usePaymentOrderStatus(activeOrderCode, isOpen);

  // A new order each time the window opens, or on retry.
  useEffect(() => {
    // Cleared on closing too, so a paid order cannot report success the next time.
    setOrderData(null);
    setHasFailed(false);
    if (!isOpen) return;

    setSecondsRemaining(14 * 60 + 59);
    setIsSuccess(false);
    setCopiedField(null);

    // An answer arriving after the window changed belongs to another opening.
    let isStale = false;
    createOrderMutation
      .mutateAsync({ planId: planId || planCode })
      .then((order) => {
        if (isStale) return;
        setOrderData(order);
        const seconds = order.expiredAt ? Math.floor((new Date(order.expiredAt).getTime() - Date.now()) / 1000) : 0;
        if (seconds > 0 && seconds < 24 * 3600) setSecondsRemaining(seconds);
      })
      .catch(() => {
        if (!isStale) setHasFailed(true);
      });
    return () => {
      isStale = true;
    };
  }, [isOpen, planId, planCode, attempt]);

  // When order status is PAID from polling or SSE
  useEffect(() => {
    if (orderStatusQuery.data?.status === 'PAID' && !isSuccess) {
      setIsSuccess(true);
      const timer = setTimeout(() => {
        setIsSuccess(false);
        onClose();
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [orderStatusQuery.data?.status, isSuccess, onClose]);

  // Countdown timer
  useEffect(() => {
    if (!isOpen || secondsRemaining <= 0 || isSuccess) return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, secondsRemaining, isSuccess]);

  if (!isOpen) return null;

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const timerStr = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const currentAmount = orderData?.amount ?? price;
  const formattedPrice = new Intl.NumberFormat('vi-VN').format(currentAmount) + '₫';
  const transferCode = orderData?.orderCode ?? '';
  const accountNumber = orderData?.accountNumber ?? '';
  const accountHolderName = orderData?.accountName ?? '';
  const bankCode = orderData?.bankCode ?? '';
  const bankName = bankCode === 'MB' ? 'MB Bank' : bankCode;

  const copyToClipboard = (text: string, fieldKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    setTimeout(() => {
      setCopiedField(null);
    }, 2000);
  };

  const handleConfirmPayment = async () => {
    try {
      if (activeOrderCode) {
        const check = await orderStatusQuery.refetch();
        if (check.data?.status === 'PAID') {
          setIsSuccess(true);
          setTimeout(() => {
            setIsSuccess(false);
            onClose();
          }, 2500);
          return;
        }
      }

      // Backend API call: POST /api/v1/subscriptions/subscribe
      const targetPlanId = planId || planCode || 'PRO';

      await subscribeMutation.mutateAsync({
        planId: targetPlanId,
        paymentMethod: 'BANK_TRANSFER',
        autoRenew: true,
        notes: `Transfer note: ${transferCode}`,
      });

      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
      }, 2500);
    } catch {
      // Handled by service
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm transition-opacity duration-200"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-[720px] bg-white dark:bg-[#1e1f20] rounded-3xl border border-slate-200 dark:border-[#444746] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header Flat */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-[#3c4043] flex items-center justify-between bg-slate-50 dark:bg-[#1e1f20]">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-blue-600 dark:text-[#a8c7fa] text-[22px]">
              payments
            </span>
            <h3 className="font-bold text-slate-900 dark:text-[#e3e3e3] text-base sm:text-lg">
              {t('title', { planName })}
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 dark:bg-[#282a2c] text-blue-700 dark:text-[#a8c7fa] border border-blue-200 dark:border-[#3c4043]">
              {isYearly ? t('badgeYearly', { planName }) : t('badgeMonthly', { planName })}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 dark:text-[#8e918f] hover:text-slate-700 dark:hover:text-[#e3e3e3] hover:bg-slate-200 dark:hover:bg-[#282a2c] transition-colors cursor-pointer"
            type="button"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Modal Body Wrapper */}
        <div className="p-6 overflow-y-auto">
          {/* Success State */}
          {isSuccess ? (
            <div className="flex flex-col items-center justify-center py-12 text-center gap-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center animate-bounce">
                <span className="material-symbols-outlined text-[36px]">check_circle</span>
              </div>
              <h4 className="text-xl font-bold text-slate-900 dark:text-[#e3e3e3]">
                {t('step2.successTitle')}
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#c4c7c5] max-w-md">
                {t('step2.successDesc', { planName })}
              </p>
            </div>
          ) : !orderData ? (
            <div className="flex flex-col items-center gap-4 py-12 text-center">
              {hasFailed ? (
                <>
                  <span aria-hidden="true" className="material-symbols-outlined text-[36px] text-amber-600 dark:text-amber-400">
                    error
                  </span>
                  <p role="alert" className="max-w-md text-sm text-slate-700 dark:text-[#c4c7c5]">{t('createFailed')}</p>
                  <button
                    type="button"
                    onClick={() => setAttempt((value) => value + 1)}
                    className="rounded-full bg-primary-container px-5 py-2 text-sm font-bold text-primary-on-container cursor-pointer"
                  >
                    {t('retry')}
                  </button>
                </>
              ) : (
                <p role="status" className="text-sm text-slate-600 dark:text-[#c4c7c5]">{t('creating')}</p>
              )}
            </div>
          ) : (
            /* VIEW 2: KHUNG QUÉT MÃ VIETQR TỰ ĐỘNG - MATERIAL FLAT DESIGN */
            <div className="flex flex-col gap-5">
              {/* Header status */}
              <div className="flex justify-end pb-3 border-b border-slate-200 dark:border-[#3c4043]">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-[#282a2c] border border-slate-200 dark:border-[#3c4043]">
                  <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-[#a8c7fa] animate-pulse" />
                  <span className="text-xs text-slate-600 dark:text-[#c4c7c5] font-medium">
                    {t('step2.waitingStatus')}
                  </span>
                  <span className="text-xs font-mono text-slate-900 dark:text-[#e3e3e3] font-bold ml-1 px-1.5 py-0.5 rounded bg-white dark:bg-[#1e1f20] border border-slate-200 dark:border-[#3c4043]">
                    {timerStr}
                  </span>
                </div>
              </div>

              {/* Grid 2 Column: QR code & Account Details */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
                {/* Left: Clean QR Code Card */}
                <div className="md:col-span-5 flex flex-col items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-[#282a2c] border border-slate-200 dark:border-[#3c4043]">
                  <div className="w-full flex flex-col items-center">
                    <div className="p-3 bg-white rounded-xl flex flex-col items-center shadow-md w-full max-w-[210px]">
                      {/* Header VietQR/Napas MB Bank */}
                      <div className="w-full flex items-center justify-between pb-2 mb-1.5 border-b border-slate-200">
                        <div className="flex items-center gap-1">
                          <span className="font-bold text-[11px] tracking-tight text-blue-700">
                            VietQR
                          </span>
                          <span className="text-[9px] text-slate-500 font-medium">
                            | NAPAS 247
                          </span>
                        </div>
                        <div className="text-[9px] font-bold text-red-600 bg-red-50 px-1 py-0.5 rounded border border-red-200">
                          {bankName.toUpperCase()}
                        </div>
                      </div>

                      {/* Dynamic Scannable VietQR SePay Image */}
                      <div className="py-1 min-h-[180px] flex items-center justify-center">
                        <div className="relative group flex flex-col items-center">
                          <img
                            src={orderData.qrUrl}
                            alt="Mã VietQR chuyển khoản thanh toán SePay"
                            className="w-44 h-44 object-contain rounded-lg shadow-sm select-none bg-white p-1"
                            loading="eager"
                          />
                          <a
                            href={orderData.qrUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 text-[11px] text-blue-600 dark:text-[#a8c7fa] hover:underline flex items-center gap-1 font-medium cursor-pointer"
                          >
                            <span>Mở ảnh QR gốc</span>
                            <span className="material-symbols-outlined text-[13px]">open_in_new</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Transfer Information Details */}
                <div className="md:col-span-7 flex flex-col justify-between gap-3.5">
                  <div className="p-4 bg-slate-50 dark:bg-[#282a2c] rounded-2xl border border-slate-200 dark:border-[#3c4043] flex flex-col gap-2.5">
                    {/* Bank */}
                    <div className="flex items-center justify-between py-1 border-b border-slate-200 dark:border-[#3c4043] text-xs">
                      <span className="text-slate-500 dark:text-[#8e918f]">{t('step2.bank')}</span>
                      <span className="text-slate-900 dark:text-[#e3e3e3] font-semibold flex items-center gap-1">
                        <span className="text-red-500 font-bold">{bankName}</span>{bankCode === 'MB' ? ' (Quân Đội)' : ''}
                      </span>
                    </div>

                    {/* Account Holder */}
                    <div className="flex items-center justify-between py-1 border-b border-slate-200 dark:border-[#3c4043] text-xs">
                      <span className="text-slate-500 dark:text-[#8e918f]">
                        {t('step2.accountHolder')}
                      </span>
                      <span className="text-slate-900 dark:text-[#e3e3e3] font-semibold uppercase tracking-wide">
                        {accountHolderName}
                      </span>
                    </div>

                    {/* Account Number */}
                    <div className="flex items-center justify-between py-1 border-b border-slate-200 dark:border-[#3c4043] text-xs">
                      <span className="text-slate-500 dark:text-[#8e918f]">
                        {t('step2.accountNumber')}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-blue-700 dark:text-[#a8c7fa] font-mono font-bold text-sm tracking-wider">
                          {accountNumber}
                        </span>
                        <button
                          onClick={() => copyToClipboard(accountNumber, 'stk')}
                          className="px-2 py-0.5 rounded-lg bg-white dark:bg-[#1e1f20] hover:bg-slate-100 dark:hover:bg-[#323639] text-slate-700 dark:text-[#c4c7c5] hover:text-slate-900 dark:hover:text-[#e3e3e3] transition-colors text-[11px] font-medium flex items-center gap-1 border border-slate-200 dark:border-[#3c4043] cursor-pointer"
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[13px]">
                            {copiedField === 'stk' ? 'done' : 'content_copy'}
                          </span>
                          <span>{copiedField === 'stk' ? t('step2.copied') : t('step2.copy')}</span>
                        </button>
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="flex items-center justify-between py-1 border-b border-slate-200 dark:border-[#3c4043] text-xs">
                      <span className="text-slate-500 dark:text-[#8e918f]">{t('step2.amount')}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-amber-600 dark:text-amber-400 font-mono font-bold text-base">
                          {formattedPrice}
                        </span>
                        <button
                          onClick={() => copyToClipboard(String(currentAmount), 'price')}
                          className="px-2 py-0.5 rounded-lg bg-white dark:bg-[#1e1f20] hover:bg-slate-100 dark:hover:bg-[#323639] text-slate-700 dark:text-[#c4c7c5] hover:text-slate-900 dark:hover:text-[#e3e3e3] transition-colors text-[11px] font-medium flex items-center gap-1 border border-slate-200 dark:border-[#3c4043] cursor-pointer"
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[13px]">
                            {copiedField === 'price' ? 'done' : 'content_copy'}
                          </span>
                          <span>{copiedField === 'price' ? t('step2.copied') : t('step2.copy')}</span>
                        </button>
                      </div>
                    </div>

                    {/* Transfer Note */}
                    <div className="p-3 rounded-xl bg-white dark:bg-[#1e1f20] border border-slate-200 dark:border-[#3c4043] flex flex-col gap-1.5 mt-1">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-[#8e918f]">
                        {t('step2.transferNote')}
                      </span>
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-blue-700 dark:text-[#a8c7fa] text-sm tracking-wide">
                          {transferCode}
                        </span>
                        <button
                          onClick={() => copyToClipboard(transferCode, 'note')}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-[#282a2c] hover:bg-blue-100 dark:hover:bg-[#323639] text-blue-700 dark:text-[#a8c7fa] text-xs font-semibold flex items-center gap-1 transition-colors border border-blue-200 dark:border-[#3c4043] cursor-pointer"
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[14px]">
                            {copiedField === 'note' ? 'done' : 'content_copy'}
                          </span>
                          <span>{copiedField === 'note' ? t('step2.copied') : t('step2.copy')}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Auto-activation note */}
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#282a2c] border border-slate-200 dark:border-[#3c4043] flex items-start gap-2.5 text-xs text-slate-600 dark:text-[#c4c7c5]">
                    <span className="material-symbols-outlined text-blue-600 dark:text-[#a8c7fa] text-[18px] shrink-0 mt-0.5">
                      verified
                    </span>
                    <span>{t('step2.autoNote')}</span>
                  </div>

                  {/* Bottom Action buttons */}
                  <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
                    <button
                      onClick={handleConfirmPayment}
                      disabled={subscribeMutation.isPending}
                      className="w-full py-2.5 px-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white dark:bg-[#a8c7fa] dark:hover:bg-[#b9d5fb] dark:text-[#00325b] font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      type="button"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        {subscribeMutation.isPending ? 'hourglass_top' : 'check_circle'}
                      </span>
                      <span>
                        {subscribeMutation.isPending
                          ? t('step2.completingBtn')
                          : t('step2.completeBtn')}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
