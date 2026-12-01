'use client';

import { useState, useMemo, ChangeEvent, FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { useRegister } from './useRegister';
import { registerInputSchema } from '../schemas/auth.schema';
import { RegisterFormState, RegisterFormErrors } from '../types';
import { missingPasswordRules, PASSWORD_RULES } from '../utils/password-rules';
import { authErrorKey, errorCodeOf } from '../utils/auth-errors';
import { expectFirstSignIn } from '../utils/first-visit';

const INITIAL_FORM_STATE: RegisterFormState = {
  lastName: '',
  middleName: '',
  firstName: '',
  email: '',
  password: '',
  confirmPassword: '',
  termsAccepted: true,
};

export interface PasswordStrength {
  score: number;
  label: string;
  isMax: boolean;
}

export function useRegisterForm() {
  const tRegister = useTranslations('auth.register');
  const tValidation = useTranslations('validation');
  const tErrors = useTranslations('errors');
  const tVerification = useTranslations('auth.verification');

  const [formData, setFormData] = useState<RegisterFormState>(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<RegisterFormErrors>({});
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  // The address the verification mail went to; set once registration succeeds.
  const [sentTo, setSentTo] = useState<string | null>(null);

  const registerMutation = useRegister();

  const passwordStrength: PasswordStrength = useMemo(() => {
    const pwd = formData.password;
    if (!pwd) return { score: 0, label: tRegister('strengthEmpty'), isMax: false };

    const passedCriteria = Object.keys(PASSWORD_RULES).length - missingPasswordRules(pwd).length;

    let label = tRegister('strengthWeak');
    if (passedCriteria === 2) label = tRegister('strengthMedium');
    else if (passedCriteria === 3) label = tRegister('strengthStrong');
    else if (passedCriteria === 4) label = tRegister('strengthVeryStrong');

    return {
      score: passedCriteria,
      label,
      isMax: passedCriteria === 4,
    };
  }, [formData.password, tRegister]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errors[name as keyof RegisterFormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const togglePasswordVisibility = (): void => {
    setShowPassword((prev) => !prev);
  };

  const toggleConfirmPasswordVisibility = (): void => {
    setShowConfirmPassword((prev) => !prev);
  };

  const handleRegister = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setErrors({});

    const validationResult = registerInputSchema.safeParse(formData);

    if (!validationResult.success) {
      const fieldErrors: RegisterFormErrors = {};
      for (const issue of validationResult.error.issues) {
        const fieldName = issue.path[0] as keyof RegisterFormErrors;
        if (!fieldErrors[fieldName]) {
          const rawMessage = issue.message;
          if (rawMessage === 'validation.passwordWeak') {
            const missing = missingPasswordRules(formData.password)
              .map((rule) => tValidation(`passwordRule.${rule}`))
              .join(', ');
            fieldErrors[fieldName] = tValidation('passwordWeak', { missing });
          } else if (rawMessage.startsWith('validation.')) {
            const key = rawMessage.replace('validation.', '') as Parameters<typeof tValidation>[0];
            fieldErrors[fieldName] = tValidation(key);
          } else {
            fieldErrors[fieldName] = rawMessage;
          }
        }
      }
      setErrors(fieldErrors);
      return;
    }

    try {
      await registerMutation.mutateAsync(validationResult.data);
      expectFirstSignIn(validationResult.data.email);
      setSentTo(validationResult.data.email);
    } catch (error) {
      const key = authErrorKey(errorCodeOf(error));
      setErrors({
        general: key ? tVerification(key) : tErrors('registerFailed'),
      });
    }
  };

  /** Back to the form, for someone who typed the wrong address. */
  const startOver = (): void => {
    setSentTo(null);
    setFormData((prev) => ({ ...prev, email: '' }));
  };

  return {
    formData,
    errors,
    showPassword,
    showConfirmPassword,
    passwordStrength,
    isLoading: registerMutation.isPending,
    isSuccess: sentTo !== null,
    sentTo,
    startOver,
    handleChange,
    togglePasswordVisibility,
    toggleConfirmPasswordVisibility,
    handleRegister,
  };
}
