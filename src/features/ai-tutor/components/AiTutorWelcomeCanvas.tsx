'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { SUGGESTION_TOPICS } from '../constants';
import { SuggestionTopic } from '../types';

interface AiTutorWelcomeCanvasProps {
  userFullName?: string;
  onSelectPrompt: (prompt: string) => void;
  onSendMessage: (text: string) => void;
}

export function AiTutorWelcomeCanvas({
  userFullName = '',
  onSelectPrompt,
  onSendMessage,
}: AiTutorWelcomeCanvasProps) {
  const t = useTranslations('aiTutor');
  const [welcomeInput, setWelcomeInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);

  const firstName = userFullName.split(' ').slice(-1)[0] || '';

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && welcomeInput.trim()) {
      e.preventDefault();
      onSendMessage(welcomeInput.trim());
      setWelcomeInput('');
    }
  };

  const handleCardClick = (topic: SuggestionTopic) => {
    onSendMessage(topic.prompt);
  };

  const handleChipClick = (prefix: string) => {
    setWelcomeInput((prev) => (prev ? `${prefix}: ${prev}` : `${prefix}: `));
  };

  return (
    <div className="flex flex-col w-full h-full relative overflow-hidden bg-[#F0F4F9] dark:bg-[#131314] text-slate-800 dark:text-[#E3E3E3]">
      {/* Central Welcome Experience Canvas */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 md:px-8 py-6 flex flex-col justify-between items-center max-w-5xl mx-auto w-full scrollbar-thin">
        <div className="hidden lg:block shrink-0 h-4" />

        <div className="w-full flex flex-col items-center text-center my-auto max-w-3xl">
          {/* Socratic Mascot */}
          <div className="relative mb-3 group">
            <img
              src="/socratic_mascot.png"
              alt="Socratic AI Mascot"
              className="w-24 h-24 sm:w-28 sm:h-28 object-contain filter drop-shadow-[0_8px_20px_rgba(0,0,0,0.18)] dark:drop-shadow-[0_8px_24px_rgba(168,199,250,0.3)] select-none transition-transform duration-300 group-hover:scale-105"
            />
          </div>

          {/* Socratic Persona Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#D3E3FD] dark:bg-[#162B4D] mb-5 border-none">
            <div className="w-5 h-5 rounded-full overflow-hidden shrink-0">
              <img src="/socratic_mascot.png" alt="Socratic AI" className="w-full h-full object-contain" />
            </div>
            <span className="text-xs text-[#041E49] dark:text-[#D3E3FD] font-medium">
              {t('subtitle')}
            </span>
          </div>

          {/* Main Headline */}
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-[#E3E3E3] tracking-tight mb-2.5">
            {t('welcomeHeadline', { name: firstName })}
          </h1>
          <p className="text-sm sm:text-[15px] text-slate-600 dark:text-[#C4C7C5] max-w-xl mx-auto mb-8 leading-relaxed">
            {t('welcomeSubtitle')}
          </p>

          {/* Prominent Floating Capsule Input Box */}
          <div className="w-full bg-white dark:bg-[#1E1F20] rounded-3xl border-none shadow-none p-2.5 transition-all mb-8 relative">
            <div className="flex items-center gap-2 px-2 pt-1 pb-2">
              {/* Attachment Button */}
              <button
                className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-[#F0F4F9] dark:hover:bg-[#282A2C] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-all shrink-0 cursor-pointer"
                title={t('attachTooltip')}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
              </button>

              {/* Input field */}
              <div className="flex-1 relative flex items-center min-w-0">
                <input
                  value={welcomeInput}
                  onChange={(e) => setWelcomeInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-full bg-transparent border-0 focus:ring-0 p-0 text-slate-900 dark:text-[#E3E3E3] text-[15px] placeholder:text-slate-400 dark:placeholder:text-[#8E918F] focus:outline-none"
                  placeholder={isRecording ? t('voiceListening') : t('inputPlaceholder')}
                  type="text"
                />
              </div>


              {/* Special Tools: Formula & Voice */}
              <button
                onClick={() => setWelcomeInput((prev) => prev + ' $O(N \\log N)$ ')}
                className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-[#F0F4F9] dark:hover:bg-[#282A2C] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors shrink-0 cursor-pointer"
                title={t('formulaTooltip')}
                type="button"
              >
                <span className="material-symbols-outlined text-[19px]">functions</span>
              </button>

              <button
                onClick={() => setIsRecording((prev) => !prev)}
                className={`flex items-center justify-center w-9 h-9 rounded-full hover:bg-[#F0F4F9] dark:hover:bg-[#282A2C] transition-colors shrink-0 cursor-pointer ${isRecording ? 'text-red-500 animate-pulse bg-[#FAD2CF] dark:bg-[#3C1919]' : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                title={t('voiceTooltip')}
                type="button"
              >
                <span className="material-symbols-outlined text-[20px]">mic</span>
              </button>

              {/* Send Button */}
              <button
                onClick={() => {
                  if (welcomeInput.trim()) {
                    onSendMessage(welcomeInput.trim());
                    setWelcomeInput('');
                  }
                }}
                disabled={!welcomeInput.trim()}
                className="flex items-center justify-center w-9 h-9 rounded-full bg-[#D3E3FD] hover:bg-[#B9D0F9] disabled:opacity-40 text-[#041E49] dark:bg-[#A8C7FA] dark:hover:bg-[#8AB4F8] dark:text-[#062E6F] border-none shadow-none active:scale-95 transition-all shrink-0 cursor-pointer"
                title={t('sendTooltip')}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">arrow_upward</span>
              </button>
            </div>

            {/* Inner quick tags bar inside capsule */}
            <div className="flex items-center justify-between px-3 pt-2 pb-1.5 border-none bg-[#F0F4F9] dark:bg-[#282A2C] rounded-2xl">
              <div className="flex items-center gap-2 overflow-x-auto text-left py-0.5 scrollbar-none">
                <span className="text-xs text-slate-400 flex items-center gap-1 shrink-0 font-medium">
                  <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
                  {t('hintMode')}
                </span>
                <button
                  onClick={() => handleChipClick('Hãy hướng dẫn tôi bằng phương pháp Socratic từng bước')}
                  className="px-3 py-1 rounded-full bg-white dark:bg-[#1E1F20] hover:bg-[#E1E5EA] dark:hover:bg-[#333537] text-slate-700 dark:text-[#C4C7C5] text-xs font-medium transition-all shrink-0 border-none"
                  type="button"
                >
                  {t('hintCriticalThinking')}
                </button>
                <button
                  onClick={() => handleChipClick('Tìm lỗi sai và phân tích logic đoạn mã này')}
                  className="px-3 py-1 rounded-full bg-white dark:bg-[#1E1F20] hover:bg-[#E1E5EA] dark:hover:bg-[#333537] text-slate-700 dark:text-[#C4C7C5] text-xs font-medium transition-all shrink-0 border-none"
                  type="button"
                >
                  {t('hintDebugCode')}
                </button>
                <button
                  onClick={() => handleChipClick('Cho tôi câu hỏi trắc nghiệm kiểm tra độ hiểu')}
                  className="px-3 py-1 rounded-full bg-white dark:bg-[#1E1F20] hover:bg-[#E1E5EA] dark:hover:bg-[#333537] text-slate-700 dark:text-[#C4C7C5] text-xs font-medium transition-all shrink-0 border-none"
                  type="button"
                >
                  {t('hintQuiz')}
                </button>
              </div>
              <span className="hidden sm:inline font-mono text-slate-400 text-[11px] whitespace-nowrap pl-2">
                {t('pressEnter')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
