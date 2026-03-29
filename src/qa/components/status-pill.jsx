import React from 'react';

import { Badge } from '@/components/ui/badge';
import { getStatusTone } from '@/qa/lib/helpers';

export function StatusPill({ children, tone }) {
  return (
    <Badge variant="outline" className={`border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${getStatusTone(tone)}`}>
      {children}
    </Badge>
  );
}
