import React from 'react';
import { CalendarClock, Flame, Trophy, Zap } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { MetricCard } from '@/qa/components/metric-card';
import { PageShell } from '@/qa/components/page-shell';
import { ProfileAvatar } from '@/qa/components/profile-avatar';
import { SectionCard } from '@/qa/components/section-card';
import { StatusPill } from '@/qa/components/status-pill';
import { TutorialWalkthrough } from '@/qa/components/tutorial-walkthrough';
import { useQaApp } from '@/qa/hooks/use-qa-app';
import { formatNumber, formatRelativeTime, getLocalizedText } from '@/qa/lib/helpers';

const TUTORIAL_STEPS = ['overview', 'campaigns', 'bugs', 'leaderboard', 'learning'];

export function DashboardPage() {
  const { t } = useTranslation(['dashboard', 'common', 'bugReport']);
  const {
    currentTester,
    state,
    language,
    xpProgress,
    tutorialSeen,
    markTutorialSeen,
    pickCampaign,
  } = useQaApp();
  const navigate = useNavigate();
  const [tutorialIndex, setTutorialIndex] = React.useState(0);

  const myAssignments = state.assignments.filter((assignment) => assignment.tester_id === currentTester.id);
  const myCampaigns = myAssignments
    .map((assignment) => ({
      assignment,
      campaign: state.campaigns.find((campaign) => campaign.id === assignment.campaign_id),
    }))
    .filter((item) => item.campaign);
  const assignmentByCampaign = new Map(myAssignments.map((assignment) => [assignment.campaign_id, assignment]));
  const openAssignments = myCampaigns.filter(
    ({ assignment }) => !['accepted', 'rejected'].includes(assignment.status)
  );
  const activeCampaigns = state.campaigns.filter((campaign) => campaign.status === 'active');
  const suggestedCampaigns =
    activeCampaigns.filter((campaign) =>
      campaign.testing_types.some((typeId) => currentTester.testing_types.includes(typeId))
    ).slice(0, 3) || activeCampaigns.slice(0, 3);
  const campaignList = suggestedCampaigns.length ? suggestedCampaigns : activeCampaigns.slice(0, 3);
  const recentActivity = state.activity.slice(0, 6);
  const announcements = state.announcements.slice(0, 3);
  const communityLeaders = state.testers.slice(0, 5);
  const badges = currentTester.badges ?? [];

  async function handleOpenCampaignRun(campaignId) {
    const result = await pickCampaign(campaignId);

    if (!result.ok) {
      return;
    }

    navigate(`/qa/campaigns/${campaignId}/run`);
  }

  const stats = {
    bugs: state.bugs.filter((bug) => bug.reporter_id === currentTester.id).length,
    tests: state.testResults.filter((result) => result.tester_id === currentTester.id).length,
    sessions: myAssignments.length,
    streak: currentTester.streak_days,
  };

  function goToNextTutorialStep() {
    if (tutorialIndex === TUTORIAL_STEPS.length - 1) {
      markTutorialSeen();
      return;
    }

    setTutorialIndex((previous) => previous + 1);
  }

  return (
    <PageShell title={t('dashboard:home.title', { name: currentTester.display_name })} description={t('dashboard:home.copy')}>
      <div className="space-y-6">
        {!currentTester.is_verified ? (
          <div className="rounded-[1.35rem] border border-blue-400/25 bg-blue-500/10 px-4 py-3 text-sm text-blue-100">
            {t('dashboard:home.verifyReminder')}
          </div>
        ) : null}

        <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <SectionCard
            title={t('dashboard:profile.title')}
            description={t('dashboard:profile.copy')}
            eyebrow={t('common:nav.profile')}
            action={
              <Link to="/qa/profile">
                <Button variant="outline" className="rounded-full border-white/10 bg-white/5">
                  {t('common:nav.profile')}
                </Button>
              </Link>
            }
          >
            <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
              <div className="flex items-center gap-4">
                <ProfileAvatar tester={currentTester} className="h-20 w-20" />
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="qa-heading text-3xl font-bold">{currentTester.display_name}</p>
                    <StatusPill tone="medium">{t(`common:levels.${currentTester.level}`)}</StatusPill>
                  </div>
                  <p className="text-sm text-muted-foreground">{currentTester.country}</p>
                  <p className="text-sm text-muted-foreground">{currentTester.timezone}</p>
                </div>
              </div>

              <div className="qa-surface-soft min-w-[260px] rounded-[1.35rem] p-4">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span>{t('common:labels.xp')}</span>
                  <span>{formatNumber(currentTester.xp, language)}</span>
                </div>
                <Progress value={xpProgress.progress} className="h-2 bg-white/10" />
                <p className="mt-2 text-xs text-muted-foreground">
                  {xpProgress.nextLevel
                    ? t('dashboard:profile.progress', {
                        points: formatNumber(xpProgress.remaining, language),
                        level: t(`common:levels.${xpProgress.nextLevel.id}`),
                      })
                    : t('dashboard:profile.maxLevel')}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label={t('common:labels.bugs')} value={formatNumber(stats.bugs, language)} accent="from-pink-500 to-orange-400" />
              <MetricCard label={t('common:labels.testsCompleted')} value={formatNumber(stats.tests, language)} accent="from-sky-500 to-cyan-400" />
              <MetricCard label={t('common:labels.sessionsLogged')} value={formatNumber(stats.sessions, language)} accent="from-emerald-500 to-lime-400" />
              <MetricCard label={t('common:labels.streakDays')} value={formatNumber(stats.streak, language)} accent="from-orange-400 to-pink-500" />
            </div>

            {badges.length ? (
              <div className="mt-6 flex flex-wrap gap-2">
                {badges.map((badgeId) => (
                  <StatusPill key={badgeId} tone="verified">
                    {t(`common:badges.${badgeId}`)}
                  </StatusPill>
                ))}
              </div>
            ) : null}
          </SectionCard>

          <SectionCard
            title={t('dashboard:campaigns.title')}
            description={t('dashboard:campaigns.copy')}
            eyebrow={t('common:actions.viewAll')}
          >
            <div className="grid gap-3">
              <Link to="/qa/report">
                <Button className="h-12 w-full justify-between rounded-[1rem] px-4 text-left text-sm font-semibold">
                  <span>{t('bugReport:page.title')}</span>
                  <span>{t('common:actions.next')}</span>
                </Button>
              </Link>
              <Link to="/qa/campaigns">
                <Button variant="outline" className="qa-field h-12 justify-between rounded-[1rem] px-4 text-left text-sm font-semibold">
                  <span>{t('common:nav.campaigns')}</span>
                  <span>{t('common:actions.viewAll')}</span>
                </Button>
              </Link>
              <Link to="/qa/bugs">
                <Button variant="outline" className="qa-field h-12 justify-between rounded-[1rem] px-4 text-left text-sm font-semibold">
                  <span>{t('common:nav.bugs')}</span>
                  <span>{t('common:actions.viewAll')}</span>
                </Button>
              </Link>
            </div>

            <div className="qa-divider my-5" />

            <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
              <div className="qa-surface-soft rounded-[1.25rem] p-4">
                <p className="qa-kicker text-muted-foreground">{t('dashboard:tasks.title')}</p>
                <p className="qa-heading mt-2 text-2xl font-bold">{formatNumber(openAssignments.length, language)}</p>
              </div>
              <div className="qa-surface-soft rounded-[1.25rem] p-4">
                <p className="qa-kicker text-muted-foreground">{t('common:nav.campaigns')}</p>
                <p className="qa-heading mt-2 text-2xl font-bold">{formatNumber(activeCampaigns.length, language)}</p>
              </div>
              <div className="qa-surface-soft rounded-[1.25rem] p-4">
                <p className="qa-kicker text-muted-foreground">{t('dashboard:announcements.title')}</p>
                <p className="qa-heading mt-2 text-2xl font-bold">{formatNumber(announcements.length, language)}</p>
              </div>
            </div>
          </SectionCard>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
          <SectionCard
            title={t('dashboard:tasks.title')}
            description={t('dashboard:tasks.copy')}
            eyebrow={t('dashboard:tasks.title')}
          >
            <div className="space-y-3">
              {openAssignments.length ? (
                openAssignments.map(({ assignment, campaign }) => (
                  <div key={assignment.id} className="qa-surface-soft rounded-[1.3rem] p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusPill tone={assignment.status}>{t(`common:taskStatus.${assignment.status}`)}</StatusPill>
                          {campaign.platforms.map((platform) => (
                            <StatusPill key={`${assignment.id}-${platform}`} tone="medium">
                              {t(`common:platforms.${platform}`)}
                            </StatusPill>
                          ))}
                        </div>
                        <p className="font-semibold">{getLocalizedText(campaign.title, language)}</p>
                        <p className="text-sm leading-6 text-muted-foreground">
                          {t('dashboard:tasks.testCases', {
                            count: formatNumber(campaign.test_cases.length, language),
                          })}
                          {campaign.test_cases[0]
                            ? `, ${getLocalizedText(campaign.test_cases[0].title, language)}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Link to={`/qa/campaigns/${campaign.id}/run`}>
                          <Button variant="outline" className="rounded-full border-white/10 bg-white/5">
                            {t('dashboard:tasks.logResults')}
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="qa-empty-state rounded-[1.35rem] px-4 py-8 text-sm text-muted-foreground">
                  {t('dashboard:tasks.empty')}
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard
            title={t('dashboard:campaigns.title')}
            description={t('dashboard:campaigns.copy')}
            eyebrow={t('common:nav.campaigns')}
            action={
              <Link to="/qa/campaigns">
                <Button variant="outline" className="rounded-full border-white/10 bg-white/5">
                  {t('common:actions.viewAll')}
                </Button>
              </Link>
            }
          >
            <div className="space-y-3">
              {campaignList.length ? (
                campaignList.map((campaign) => (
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
                        <div className="flex flex-wrap gap-2">
                          {campaign.testing_types.slice(0, 3).map((typeId) => (
                            <span key={`${campaign.id}-${typeId}`} className="rounded-full bg-white/10 px-3 py-1 text-xs text-muted-foreground">
                              {t(`common:testingTypes.${typeId}`)}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex min-w-[120px] flex-col items-start gap-3 sm:items-end">
                        <p className="text-sm text-muted-foreground">{campaign.estimate_minutes}m</p>
                        <Button className="rounded-full" onClick={() => handleOpenCampaignRun(campaign.id)}>
                          {assignmentByCampaign.has(campaign.id)
                            ? t('campaigns:runner.resume')
                            : t('common:actions.pickUp')}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="qa-empty-state rounded-[1.35rem] px-4 py-8 text-sm text-muted-foreground">
                  {t('dashboard:campaigns.copy')}
                </div>
              )}
            </div>
          </SectionCard>
        </section>

        <section className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
          <SectionCard title={t('dashboard:announcements.title')} description={t('dashboard:announcements.copy')} eyebrow={t('dashboard:announcements.title')}>
            <div className="space-y-3">
              {announcements.length ? (
                announcements.map((announcement) => (
                  <div key={announcement.id} className="qa-surface-soft rounded-[1.25rem] p-4">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <StatusPill tone="high">{t(`dashboard:announcements.types.${announcement.type}`)}</StatusPill>
                      <span className="text-xs text-muted-foreground">{formatRelativeTime(announcement.created_at, language)}</span>
                    </div>
                    <p className="font-semibold">{getLocalizedText(announcement.title, language)}</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {getLocalizedText(announcement.body, language)}
                    </p>
                  </div>
                ))
              ) : (
                <div className="qa-empty-state rounded-[1.35rem] px-4 py-8 text-sm text-muted-foreground">
                  {t('dashboard:announcements.copy')}
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard title={t('dashboard:activity.title')} description={t('dashboard:activity.copy')} eyebrow={t('dashboard:activity.title')}>
            <div className="space-y-3">
              {recentActivity.length ? (
                recentActivity.map((item) => (
                  <Card key={item.id} className="qa-surface-soft rounded-[1.25rem] border-white/0 bg-transparent shadow-none">
                    <CardContent className="flex items-start gap-3 p-4">
                      <div className="mt-1 rounded-full bg-white/10 p-2">
                        {item.type === 'bug_reported' ? <Zap className="h-4 w-4 text-pink-300" /> : null}
                        {item.type === 'task_submitted' ? <CalendarClock className="h-4 w-4 text-sky-300" /> : null}
                        {item.type === 'bug_fixed' ? <Trophy className="h-4 w-4 text-emerald-300" /> : null}
                        {item.type === 'campaign_launched' ? <Flame className="h-4 w-4 text-orange-300" /> : null}
                      </div>
                      <div>
                        <p className="text-sm font-semibold leading-6">{renderActivityCopy(item, state, language, t)}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{formatRelativeTime(item.created_at, language)}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="qa-empty-state rounded-[1.35rem] px-4 py-8 text-sm text-muted-foreground">
                  {t('dashboard:activity.copy')}
                </div>
              )}
            </div>
          </SectionCard>
        </section>

        <section className="grid gap-6 xl:grid-cols-[0.86fr_1.14fr]">
          <SectionCard title={t('dashboard:presence.title')} description={t('dashboard:presence.copy')} eyebrow={t('dashboard:presence.title')}>
            <div className="space-y-3">
              {state.onlineTesterIds.length ? (
                state.onlineTesterIds.map((testerId) => {
                  const tester = state.testers.find((item) => item.id === testerId);

                  if (!tester) {
                    return null;
                  }

                  return (
                    <div key={tester.id} className="qa-surface-soft flex items-center justify-between rounded-[1.2rem] p-3">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <ProfileAvatar tester={tester} className="h-11 w-11" />
                          <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-slate-950 bg-emerald-400" />
                        </div>
                        <div>
                          <p className="font-semibold">{tester.display_name}</p>
                          <p className="text-sm text-muted-foreground">{t(`common:levels.${tester.level}`)}</p>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">{formatRelativeTime(tester.last_active_at, language)}</span>
                    </div>
                  );
                })
              ) : (
                <div className="qa-empty-state rounded-[1.35rem] px-4 py-8 text-sm text-muted-foreground">
                  {t('dashboard:presence.copy')}
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard title={t('dashboard:leaderboard.title')} description={t('dashboard:leaderboard.copy')} eyebrow={t('common:nav.leaderboard')}>
            <div className="space-y-3">
              {communityLeaders.length ? (
                communityLeaders.map((tester, index) => (
                  <div key={tester.id} className="qa-surface-soft flex items-center justify-between rounded-[1.2rem] p-3">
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
                <div className="qa-empty-state rounded-[1.35rem] px-4 py-8 text-sm text-muted-foreground">
                  {t('dashboard:leaderboard.copy')}
                </div>
              )}
            </div>
          </SectionCard>
        </section>
      </div>

      <TutorialWalkthrough
        open={!tutorialSeen}
        step={tutorialIndex}
        totalSteps={TUTORIAL_STEPS.length}
        title={t(`dashboard:tutorial.steps.${TUTORIAL_STEPS[tutorialIndex]}.title`)}
        body={t(`dashboard:tutorial.steps.${TUTORIAL_STEPS[tutorialIndex]}.body`)}
        onNext={goToNextTutorialStep}
        onClose={markTutorialSeen}
      />
    </PageShell>
  );
}

function renderActivityCopy(item, state, language, t) {
  const bug = state.bugs.find((entry) => entry.id === item.bug_id);
  const campaign = state.campaigns.find((entry) => entry.id === item.campaign_id);

  if (item.type === 'bug_reported') {
    return t('dashboard:activity.bugReported', { name: item.actor_name, bug: bug?.title ?? '' });
  }

  if (item.type === 'task_submitted') {
    return t('dashboard:activity.taskSubmitted', {
      name: item.actor_name,
      campaign: campaign ? getLocalizedText(campaign.title, language) : '',
    });
  }

  if (item.type === 'bug_fixed') {
    return t('dashboard:activity.bugFixed', { bug: bug?.title ?? '' });
  }

  if (item.type === 'campaign_launched') {
    return t('dashboard:activity.campaignLaunched', {
      campaign: campaign ? getLocalizedText(campaign.title, language) : '',
    });
  }

  return t('dashboard:activity.generic');
}
