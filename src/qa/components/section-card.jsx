import React from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function SectionCard({
  title,
  description,
  action,
  children,
  className = '',
  eyebrow = null,
  headerClassName = '',
  contentClassName = '',
}) {
  return (
    <Card className={`qa-panel overflow-hidden rounded-[1.6rem] ${className}`}>
      <CardHeader className={`flex flex-col gap-4 border-b border-white/5 pb-4 sm:flex-row sm:items-start sm:justify-between ${headerClassName}`}>
        <div className="min-w-0 space-y-2">
          {eyebrow ? <p className="qa-kicker text-muted-foreground">{eyebrow}</p> : null}
          <CardTitle className="qa-heading text-xl md:text-[1.3rem]">{title}</CardTitle>
          {description ? <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p> : null}
        </div>
        {action}
      </CardHeader>
      <CardContent className={`pt-5 ${contentClassName}`}>{children}</CardContent>
    </Card>
  );
}
