import { ApiError } from '@/types/common';
import { MASTERY_ERROR_CODES } from '../constants';

export type MasteryErrorCode = (typeof MASTERY_ERROR_CODES)[keyof typeof MASTERY_ERROR_CODES];

/** The backend's error name when it is one the Mastery Loop screens explain. */
export function masteryErrorCode(error: unknown): MasteryErrorCode | null {
  if (!(error instanceof ApiError)) return null;
  return Object.values(MASTERY_ERROR_CODES).find((code) => code === error.errorCode) ?? null;
}
