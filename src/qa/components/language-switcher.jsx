import React from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useQaApp } from '@/qa/hooks/use-qa-app';
import { formatLocaleLanguage, getLanguageFlag } from '@/qa/lib/helpers';

const OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'ru', label: 'Русский' },
  { value: 'hi', label: 'हिन्दी' },
];

export function LanguageSwitcher({ compact = false }) {
  const { t } = useTranslation('common');
  const { language, setLanguage } = useQaApp();
  const activeOption = OPTIONS.find((option) => option.value === language) ?? OPTIONS[0];

  if (compact) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="qa-nav-pill qa-header-control h-11 rounded-full border-white/10 bg-white/5 px-4 text-sm font-semibold hover:bg-white/10"
            aria-label={t('actions.switchLanguage')}
          >
            <span>{getLanguageFlag(activeOption.value)}</span>
            <span className="max-w-[7.5rem] truncate">{formatLocaleLanguage(activeOption.value)}</span>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-48 rounded-2xl border-white/10 bg-[rgba(12,14,20,0.96)] p-2 text-white backdrop-blur-xl"
        >
          <DropdownMenuRadioGroup value={language} onValueChange={setLanguage}>
            {OPTIONS.map((option) => (
              <DropdownMenuRadioItem
                key={option.value}
                value={option.value}
                className="rounded-xl px-9 py-2.5 text-sm focus:bg-white/10 focus:text-white"
              >
                <span className="mr-2">{getLanguageFlag(option.value)}</span>
                <span>{option.label}</span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div className="qa-nav-pill flex flex-wrap items-center gap-1 rounded-full p-1">
      {OPTIONS.map((option) => {
        const isActive = option.value === language;

        return (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant={isActive ? 'default' : 'ghost'}
            className={`rounded-full px-3 text-xs ${isActive ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'}`}
            onClick={() => setLanguage(option.value)}
            aria-label={t('actions.switchLanguage')}
          >
            <span>{getLanguageFlag(option.value)}</span>
            <span>{option.label}</span>
          </Button>
        );
      })}
    </div>
  );
}
