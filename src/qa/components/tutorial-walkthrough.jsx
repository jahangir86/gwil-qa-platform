import React from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function TutorialWalkthrough({ open, step, totalSteps, title, body, onNext, onClose }) {
  const { t } = useTranslation('dashboard');

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-4 backdrop-blur sm:items-center">
      <Card className="qa-panel w-full max-w-xl border-white/10 bg-slate-950/90 text-white">
        <CardContent className="p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-200">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t('tutorial.badge')}</span>
              </div>
              <h2 className="qa-heading text-2xl">{title}</h2>
              <p className="mt-2 text-sm text-slate-300">{body}</p>
            </div>
            <Button variant="ghost" size="icon" className="rounded-full text-slate-300 hover:bg-white/10 hover:text-white" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="mb-5 flex gap-2">
            {Array.from({ length: totalSteps }).map((_, index) => (
              <div
                key={`tutorial-dot-${index}`}
                className={`h-2 flex-1 rounded-full ${index <= step ? 'bg-gradient-to-r from-pink-500 to-blue-500' : 'bg-white/10'}`}
              />
            ))}
          </div>

          <div className="flex justify-end">
            <Button className="rounded-full bg-white text-slate-950 hover:bg-white/90" onClick={onNext}>
              <span>{step === totalSteps - 1 ? t('tutorial.finish') : t('tutorial.next')}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
