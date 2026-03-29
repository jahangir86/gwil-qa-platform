import React from 'react';
import { useTranslation } from 'react-i18next';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageShell } from '@/qa/components/page-shell';
import { ProfileAvatar } from '@/qa/components/profile-avatar';
import { SectionCard } from '@/qa/components/section-card';
import { StatusPill } from '@/qa/components/status-pill';
import { useQaApp } from '@/qa/hooks/use-qa-app';
import { formatNumber } from '@/qa/lib/helpers';

export function LeaderboardPage() {
  const { t } = useTranslation(['dashboard', 'common']);
  const { leaderboard, language, state } = useQaApp();

  const countryBoard = [...leaderboard].sort((a, b) => a.country.localeCompare(b.country));
  const weeklyBoard = [...leaderboard].sort((a, b) => b.streak_days - a.streak_days);

  return (
    <PageShell title={t('dashboard:leaderboard.title')} description={t('dashboard:leaderboard.copy')}>
      <SectionCard title={t('dashboard:leaderboard.title')} description={t('dashboard:leaderboard.copy')}>
        <Tabs defaultValue="global">
          <TabsList className="mb-6 bg-white/10">
            <TabsTrigger value="global">{t('dashboard:leaderboard.tabs.global')}</TabsTrigger>
            <TabsTrigger value="weekly">{t('dashboard:leaderboard.tabs.weekly')}</TabsTrigger>
            <TabsTrigger value="country">{t('dashboard:leaderboard.tabs.country')}</TabsTrigger>
          </TabsList>

          <TabsContent value="global">
            <LeaderboardList testers={leaderboard} language={language} t={t} />
          </TabsContent>
          <TabsContent value="weekly">
            <LeaderboardList testers={weeklyBoard} language={language} t={t} showStreak />
          </TabsContent>
          <TabsContent value="country">
            <div className="grid gap-6 lg:grid-cols-2">
              {[...new Set(countryBoard.map((tester) => tester.country))].map((country) => (
                <div key={country} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="qa-heading text-xl font-bold">{country}</p>
                    <StatusPill tone="verified">
                      {state.testers.filter((tester) => tester.country === country).length}
                    </StatusPill>
                  </div>
                  <LeaderboardList testers={countryBoard.filter((tester) => tester.country === country)} language={language} t={t} compact />
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </SectionCard>
    </PageShell>
  );
}

function LeaderboardList({ testers, language, t, compact = false, showStreak = false }) {
  return (
    <div className="space-y-3">
      {testers.map((tester, index) => (
        <div key={tester.id} className="flex items-center justify-between rounded-[1.5rem] border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sm font-black text-slate-950">{index + 1}</div>
            <ProfileAvatar tester={tester} className="h-12 w-12" />
            <div>
              <p className="font-semibold">{tester.display_name}</p>
              {!compact ? <p className="text-sm text-muted-foreground">{t(`common:levels.${tester.level}`)}</p> : null}
            </div>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold">{showStreak ? formatNumber(tester.streak_days, language) : formatNumber(tester.xp, language)}</p>
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {showStreak ? t('common:labels.streakDays') : t('common:labels.xp')}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
