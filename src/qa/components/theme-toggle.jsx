import React from 'react';
import { MoonStar, SunMedium } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { useQaApp } from '@/qa/hooks/use-qa-app';

export function ThemeToggle() {
  const { t } = useTranslation('common');
  const { theme, setTheme } = useQaApp();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={() => setTheme(nextTheme)}
      className="rounded-full border-white/10 bg-white/5 hover:bg-white/10"
      aria-label={t('actions.toggleTheme')}
    >
      {theme === 'dark' ? <SunMedium className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
    </Button>
  );
}
