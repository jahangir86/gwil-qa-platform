import React from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { PageShell } from '@/qa/components/page-shell';
import { SectionCard } from '@/qa/components/section-card';

const GUIDE_KEYS = ['goodBug', 'exploratory', 'mobile', 'automation'];

export function LearningPage() {
  const { t } = useTranslation(['dashboard', 'common']);

  return (
    <PageShell title={t('dashboard:learning.title')} description={t('dashboard:learning.copy')}>
      <div className="space-y-6">
        <SectionCard title={t('dashboard:learning.guidesTitle')} description={t('dashboard:learning.guidesCopy')}>
          <div className="grid gap-4 lg:grid-cols-2">
            {GUIDE_KEYS.map((guideKey) => (
              <div key={guideKey} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
                <p className="qa-heading text-2xl font-bold">{t(`dashboard:learning.guides.${guideKey}.title`)}</p>
                <p className="mt-2 text-sm text-muted-foreground">{t(`dashboard:learning.guides.${guideKey}.copy`)}</p>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                  <li>{t(`dashboard:learning.guides.${guideKey}.pointOne`)}</li>
                  <li>{t(`dashboard:learning.guides.${guideKey}.pointTwo`)}</li>
                  <li>{t(`dashboard:learning.guides.${guideKey}.pointThree`)}</li>
                </ul>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title={t('dashboard:learning.automationTitle')} description={t('dashboard:learning.automationCopy')}>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Playwright</p>
              <pre className="mt-3 overflow-x-auto rounded-2xl bg-black/30 p-4 text-xs text-slate-200">{`test('create round', async ({ page }) => {\n  await page.goto('https://www.guesswhatilike.com');\n  await page.getByRole('button', { name: /new round/i }).click();\n});`}</pre>
            </div>
            <div className="space-y-4 rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
              <p className="qa-heading text-xl font-bold">{t('dashboard:learning.docsTitle')}</p>
              <p className="text-sm text-muted-foreground">{t('dashboard:learning.docsCopy')}</p>
              <a href="https://www.guesswhatilike.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                <span>https://www.guesswhatilike.com</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </SectionCard>
      </div>
    </PageShell>
  );
}
