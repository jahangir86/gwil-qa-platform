import React from 'react';

import { Card, CardContent } from '@/components/ui/card';

export function MetricCard({ label, value, accent, helper, className = '' }) {
  return (
    <Card className={`qa-surface-soft rounded-[1.35rem] ${className}`}>
      <CardContent className="p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="qa-kicker text-muted-foreground">{label}</p>
          <div className={`h-2.5 w-2.5 rounded-full bg-gradient-to-br ${accent}`} />
        </div>
        <p className="qa-heading text-[1.9rem] font-bold text-foreground">{value}</p>
        {helper ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{helper}</p> : null}
      </CardContent>
    </Card>
  );
}
