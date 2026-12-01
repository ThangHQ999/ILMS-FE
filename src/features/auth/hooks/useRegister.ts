'use client';

import { useMutation } from '@tanstack/react-query';
import { register } from '../services/auth.service';
import { RegisterInput, UserProfile } from '../schemas/auth.schema';

/** Registering does not sign anyone in: the address has to be verified first. */
export function useRegister() {
  return useMutation<UserProfile, Error, RegisterInput>({
    mutationFn: (input: RegisterInput) => register(input),
  });
}
