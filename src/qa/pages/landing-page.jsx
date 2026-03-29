import React from 'react';
import { ArrowRight, Bug, CheckCircle2, ClipboardList, Users2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { MetricCard } from '@/qa/components/metric-card';
import { PageShell } from '@/qa/components/page-shell';
import { ProfileAvatar } from '@/qa/components/profile-avatar';
import { SectionCard } from '@/qa/components/section-card';
import { StatusPill } from '@/qa/components/status-pill';
import { useQaApp } from '@/qa/hooks/use-qa-app';
import { formatNumber, getLocalizedText } from '@/qa/lib/helpers';

const STEP_IDS = ['register', 'pick', 'report'];

export function LandingPage() {
  const { t } = useTranslation(['landing', 'common']);
  const { dashboardStats, leaderboard, language, state } = useQaApp();

  const featuredCampaign = state.campaigns.find((campaign) => campaign.status === 'active') ?? null;
  const activeCampaigns = state.campaigns.filter((campaign) => campaign.status === 'active').slice(0, 4);
  const recentBugs = state.bugs.slice(0, 4);
  const topCrew = leaderboard.slice(0, 4);
  const stats = [
    {
      label: t('landing:stats.testers'),
      value: formatNumber(dashboardStats.totalTesters, language),
      helper: t('landing:hero.pillThree'),
      accent: 'from-pink-500 to-orange-400',
    },
    {
      label: t('landing:stats.bugs'),
      value: formatNumber(dashboardStats.totalBugs, language),
      helper: t('landing:hero.pillTwo'),
      accent: 'from-orange-400 to-yellow-300',
    },
    {
      label: t('landing:stats.sessions'),
      value: formatNumber(dashboardStats.totalSessions, language),
      helper: t('landing:hero.pillOne'),
      accent: 'from-sky-500 to-cyan-400',
    },
  ];

  return (
    <PageShell publicMode>
      <div className="space-y-6">
        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.18fr)_360px]">
          <div className="qa-panel rounded-[1.85rem] p-6 sm:p-8">
            <div className="max-w-3xl space-y-5">
              <div className="space-y-4">
                <h1 className="qa-heading max-w-4xl text-[2.85rem] font-bold leading-[0.95] sm:text-[4.6rem]">
                  {t('landing:hero.title')} <span className="qa-gradient-text">{t('landing:hero.highlight')}</span>
                </h1>
                <p className="max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">{t('landing:hero.copy')}</p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link to="/qa/register">
                  <Button className="h-12 rounded-full px-6 text-base font-semibold">
                    {t('landing:hero.primaryCta')}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/qa/login">
                  <Button variant="outline" className="h-12 rounded-full border-white/10 bg-white/5 px-6 text-base">
                    {t('common:actions.login')}
                  </Button>
                </Link>
              </div>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {stats.map((item) => (
                <MetricCard
                  key={item.label}
                  label={item.label}
                  value={item.value}
                  helper={item.helper}
                  accent={item.accent}
                />
              ))}
            </div>
          </div>

          <div className="qa-panel rounded-[1.85rem] p-5">
            <p className="qa-kicker text-muted-foreground">{t('landing:how.title')}</p>
            <div className="mt-4 space-y-3">
              {STEP_IDS.map((stepId, index) => (
                <div key={stepId} className="qa-surface-soft rounded-[1.25rem] p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-slate-950">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-semibold">{t(`landing:steps.${stepId}.title`)}</p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">{t(`landing:steps.${stepId}.copy`)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="qa-divider my-5" />

            <p className="qa-kicker text-muted-foreground">{t('landing:demo.liveCampaign')}</p>
            {featuredCampaign ? (
              <div className="mt-3 space-y-3 rounded-[1.35rem] border border-white/10 bg-white/[0.03] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone={featuredCampaign.priority}>{t(`common:priority.${featuredCampaign.priority}`)}</StatusPill>
                  {featuredCampaign.platforms.map((platform) => (
                    <StatusPill key={`${featuredCampaign.id}-${platform}`} tone="medium">
                      {t(`common:platforms.${platform}`)}
                    </StatusPill>
                  ))}
                </div>
                <div>
                  <p className="qa-heading text-2xl font-bold">{getLocalizedText(featuredCampaign.title, language)}</p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {getLocalizedText(featuredCampaign.description, language)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                  <span>
                    {formatNumber(featuredCampaign.testers_joined, language)}{' '}
                    {t('dashboard:campaigns.testersJoined')}
                  </span>
                  <span>{featuredCampaign.estimate_minutes}m</span>
                </div>
              </div>
            ) : (
              <div className="qa-empty-state mt-3 rounded-[1.35rem] px-4 py-6 text-sm text-muted-foreground">
                {t('landing:cta.copy')}
              </div>
            )}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_0.95fr]">
          <SectionCard title={t('landing:demo.label')} description={t('landing:how.copy')} eyebrow={t('landing:hero.pillOne')}>
            <div className="grid gap-4">
              {activeCampaigns.length ? (
                activeCampaigns.map((campaign) => (
                  <div key={campaign.id} className="qa-surface-soft rounded-[1.3rem] p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusPill tone={campaign.priority}>{t(`common:priority.${campaign.priority}`)}</StatusPill>
                          {campaign.platforms.map((platform) => (
                            <StatusPill key={`${campaign.id}-${platform}`} tone="medium">
                              {t(`common:platforms.${platform}`)}
                            </StatusPill>
                          ))}
                        </div>
                        <div>
                          <p className="font-semibold">{getLocalizedText(campaign.title, language)}</p>
                          <p className="mt-1 text-sm leading-6 text-muted-foreground">
                            {getLocalizedText(campaign.description, language)}
                          </p>
                        </div>
                      </div>
                      <div className="min-w-[88px] text-sm text-muted-foreground sm:text-right">
                        <p>{campaign.estimate_minutes}m</p>
                        <p className="mt-1">
                          {formatNumber(campaign.testers_joined, language)}{' '}
                          {t('dashboard:campaigns.testersJoined')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="qa-empty-state rounded-[1.35rem] px-4 py-8 text-sm text-muted-foreground">
                  {t('landing:cta.copy')}
                </div>
              )}
            </div>
          </SectionCard>

          <div className="grid gap-6">
            <SectionCard title={t('landing:stats.bugs')} description={t('landing:hero.pillTwo')} eyebrow={t('common:nav.bugs')}>
              <div className="space-y-3">
                {recentBugs.length ? (
                  recentBugs.map((bug) => (
                    <div key={bug.id} className="qa-surface-soft rounded-[1.25rem] p-4">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <StatusPill tone={bug.severity}>{t(`common:severity.${bug.severity}`)}</StatusPill>
                        <StatusPill tone={bug.status}>{t(`common:bugStatus.${bug.status}`)}</StatusPill>
                        <StatusPill tone="medium">{t(`common:platforms.${bug.platform}`)}</StatusPill>
                      </div>
                      <p className="font-semibold">{bug.title}</p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">{bug.actual_result}</p>
                    </div>
                  ))
                ) : (
                  <div className="qa-empty-state rounded-[1.25rem] px-4 py-8 text-sm text-muted-foreground">
                    {t('bugReport:similar.empty')}
                  </div>
                )}
              </div>
            </SectionCard>

            <SectionCard title={t('landing:fame.title')} description={t('landing:fame.copy')} eyebrow={t('landing:hero.pillThree')}>
              <div className="space-y-3">
                {topCrew.length ? (
                  topCrew.map((tester, index) => (
                    <div key={tester.id} className="qa-surface-soft flex items-center justify-between rounded-[1.25rem] p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-950">
                          {index + 1}
                        </div>
                        <ProfileAvatar tester={tester} className="h-11 w-11" />
                        <div>
                          <p className="font-semibold">{tester.display_name}</p>
                          <p className="text-sm text-muted-foreground">{t(`common:levels.${tester.level}`)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="qa-heading text-lg font-bold">{formatNumber(tester.xp, language)}</p>
                        <p className="text-xs text-muted-foreground">{t('common:labels.xp')}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="qa-empty-state rounded-[1.25rem] px-4 py-8 text-sm text-muted-foreground">
                    {t('landing:fame.fallback')}
                  </div>
                )}
              </div>
            </SectionCard>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <div className="qa-panel rounded-[1.5rem] p-5">
            <div className="mb-3 flex items-center gap-2 text-pink-300">
              <Users2 className="h-4 w-4" />
              <p className="qa-kicker text-muted-foreground">{t('landing:steps.register.title')}</p>
            </div>
            <p className="text-sm leading-7 text-muted-foreground">{t('landing:steps.register.copy')}</p>
          </div>
          <div className="qa-panel rounded-[1.5rem] p-5">
            <div className="mb-3 flex items-center gap-2 text-sky-300">
              <ClipboardList className="h-4 w-4" />
              <p className="qa-kicker text-muted-foreground">{t('landing:steps.pick.title')}</p>
            </div>
            <p className="text-sm leading-7 text-muted-foreground">{t('landing:steps.pick.copy')}</p>
          </div>
          <div className="qa-panel rounded-[1.5rem] p-5">
            <div className="mb-3 flex items-center gap-2 text-emerald-300">
              <Bug className="h-4 w-4" />
              <p className="qa-kicker text-muted-foreground">{t('landing:steps.report.title')}</p>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-300" />
              <p className="text-sm leading-7 text-muted-foreground">{t('landing:steps.report.copy')}</p>
            </div>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
