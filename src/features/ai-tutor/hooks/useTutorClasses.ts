'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getClassSubjectCode, getTutorClasses } from '../services/tutor-classes.service';

export function useTutorClasses(userId: string | undefined) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const classes = useQuery({
    queryKey: ['socratic', 'classes', userId],
    queryFn: getTutorClasses,
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
  const currentClass = classes.data?.find((item) => item.id === selectedId) ?? classes.data?.[0] ?? null;
  const subject = useQuery({
    queryKey: ['socratic', 'class-subject', currentClass?.id],
    queryFn: () => getClassSubjectCode(currentClass!.id),
    enabled: Boolean(currentClass),
    staleTime: 60_000,
  });

  return {
    classes: classes.data ?? [],
    isLoading: classes.isLoading,
    isError: classes.isError,
    retry: () => void classes.refetch(),
    currentClass,
    subjectCode: subject.data ?? null,
    selectClass: setSelectedId,
  };
}
