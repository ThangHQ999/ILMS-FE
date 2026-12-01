'use client';

import { useState, useRef, useCallback, ChangeEvent, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { consumePostLoginRedirect } from '@/lib/auth-redirect';
import { authErrorKey, errorCodeOf } from '../utils/auth-errors';
import { takeFirstSignIn } from '../utils/first-visit';
import { useLogin } from './useLogin';
import { loginInputSchema, type UserProfile } from '../schemas/auth.schema';
import { LoginFormState, LoginFormErrors } from '../types';

const INITIAL_FORM_STATE: LoginFormState = {
  identifier: '',
  password: '',
  rememberMe: true,
};

export interface LoginCelebrationState {
  user: UserProfile;
  targetPath: string;
}

export interface UseLoginFormOptions {
  onLoginStart?: () => void;
  onLoginFailed?: () => void;
}

export function useLoginForm(options?: UseLoginFormOptions) {
  const router = useRouter();
  const tValidation = useTranslations('validation');
  const tErrors = useTranslations('errors');
  const [formData, setFormData] = useState<LoginFormState>(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [celebration, setCelebration] = useState<LoginCelebrationState | null>(null);
  const hasNavigatedRef = useRef(false);

  const loginMutation = useLogin();
  const tVerification = useTranslations('auth.verification');
  // Set when the password was right but the address is not verified yet.
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errors[name as keyof LoginFormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const togglePasswordVisibility = (): void => {
    setShowPassword((prev) => !prev);
  };

  const completeLoginRedirect = useCallback((): void => {
    if (!celebration || hasNavigatedRef.current) return;
    hasNavigatedRef.current = true;
    router.replace(celebration.targetPath);
  }, [celebration, router]);

  const handleLogin = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (celebration || loginMutation.isPending) return;
    setErrors({});
    setUnverifiedEmail(null);

    const validationResult = loginInputSchema.safeParse({
      email: formData.identifier,
      password: formData.password,
      rememberMe: formData.rememberMe,
    });

    if (!validationResult.success) {
      const fieldErrors: LoginFormErrors = {};
      for (const issue of validationResult.error.issues) {
        const fieldName = issue.path[0] as string;
        if (fieldName === 'email') {
          fieldErrors.identifier = tValidation('identifierInvalid');
        } else if (fieldName === 'password') {
          fieldErrors.password = tValidation('passwordMinLength');
        }
      }
      setErrors(fieldErrors);
      return;
    }

    // Prevent LoginPageView's pre-authenticated redirect guard from firing mid-celebration.
    options?.onLoginStart?.();

    try {
      const user = await loginMutation.mutateAsync(validationResult.data);
      const rawRedirect =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('redirect')
          : null;
      const isFirst = takeFirstSignIn(validationResult.data.email);
      const targetPath = consumePostLoginRedirect(
        isFirst ? '/onboarding' : '/dashboard',
        rawRedirect,
      );
      router.prefetch(targetPath);
      setCelebration({ user, targetPath });
    } catch (err: unknown) {
      options?.onLoginFailed?.();
      let errorMessage = tErrors('loginFailed');
      const key = authErrorKey(errorCodeOf(err));
      if (key) {
        errorMessage = tVerification(key);
        if (key === 'notVerified') setUnverifiedEmail(validationResult.data.email);
      } else if (err instanceof Error && err.message) {
        errorMessage = err.message;
      }
      setErrors({
        general: errorMessage,
      });
    }
  };

  return {
    formData,
    errors,
    unverifiedEmail,
    showPassword,
    isLoading: loginMutation.isPending,
    isSuccess: celebration !== null,
    celebration,
    completeLoginRedirect,
    handleChange,
    togglePasswordVisibility,
    handleLogin,
  };
}
