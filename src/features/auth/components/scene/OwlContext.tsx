'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { hasNewErrors, moodOf, REACTION_MS, type OwlField, type OwlMood, type OwlReaction } from './owl-mood';

interface OwlState {
  mood: OwlMood;
  /** Password levels met, 0 to 4; null where there is no strength to show. */
  strength: number | null;
  isCelebrating: boolean;
  setField: (field: OwlField) => void;
  setPasswordShown: (isShown: boolean) => void;
  setStrength: (strength: number | null) => void;
  setCelebrating: (isCelebrating: boolean) => void;
  react: (reaction: OwlReaction) => void;
}

// Outside the shell (or in a test) the forms simply have no one to tell.
const OwlContext = createContext<OwlState>({
  mood: 'idle',
  strength: null,
  isCelebrating: false,
  setField: () => {},
  setPasswordShown: () => {},
  setStrength: () => {},
  setCelebrating: () => {},
  react: () => {},
});

export function OwlProvider({ children }: { children: React.ReactNode }) {
  const [field, setField] = useState<OwlField>('none');
  const [isPasswordShown, setPasswordShown] = useState(false);
  const [strength, setStrength] = useState<number | null>(null);
  const [isCelebrating, setCelebrating] = useState(false);
  const [reaction, setReaction] = useState<OwlReaction | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const react = useCallback((next: OwlReaction) => {
    clearTimeout(timer.current);
    setReaction(next);
    timer.current = setTimeout(() => setReaction(null), REACTION_MS[next]);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const value = useMemo(
    () => ({
      mood: moodOf(field, isPasswordShown, reaction),
      strength,
      isCelebrating,
      setField,
      setPasswordShown,
      setStrength,
      setCelebrating,
      react,
    }),
    [field, isPasswordShown, reaction, strength, isCelebrating, react],
  );
  return <OwlContext.Provider value={value}>{children}</OwlContext.Provider>;
}

export function useOwl() {
  return useContext(OwlContext);
}

/** Called by a form to tell the owl how it is going. */
export function useOwlSignals({ isPasswordShown, strength = null, errors, isSuccess = false }: {
  isPasswordShown: boolean;
  strength?: number | null;
  errors: object;
  isSuccess?: boolean;
}) {
  const { setPasswordShown, setStrength, setCelebrating, react } = useOwl();
  const errorCount = useRef(0);

  useEffect(() => setPasswordShown(isPasswordShown), [isPasswordShown, setPasswordShown]);
  useEffect(() => setStrength(strength), [strength, setStrength]);
  useEffect(() => {
    const next = hasNewErrors(errorCount.current, errors);
    errorCount.current = next.count;
    if (next.isNew) react('shake');
  }, [errors, react]);
  useEffect(() => {
    setCelebrating(isSuccess);
    if (isSuccess) react('cheer');
    return () => setCelebrating(false);
  }, [isSuccess, react, setCelebrating]);
}
