'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Links and QR codes already shared as `/classes/join?code=` open the join dialog of the class list. */
export default function JoinClassPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/classes${window.location.search}`);
  }, [router]);

  return null;
}
