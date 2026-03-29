import React from 'react';
import { Bell, History, UserRound } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageShell } from '@/qa/components/page-shell';
import { ProfileAvatar } from '@/qa/components/profile-avatar';
import { SectionCard } from '@/qa/components/section-card';
import { StatusPill } from '@/qa/components/status-pill';
import { NOTIFICATION_OPTIONS } from '@/qa/lib/constants';
import { useQaApp } from '@/qa/hooks/use-qa-app';
import {
  formatDateTime,
  formatNumber,
  formatRelativeTime,
  getLocalizedText,
} from '@/qa/lib/helpers';

const PROFILE_TABS = ['overview', 'contributions', 'notifications'];

export function ProfilePage() {
  const { t } = useTranslation(['dashboard', 'common', 'campaigns']);
  const {
    currentTester,
    state,
    language,
    updateProfile,
    markNotificationRead,
    markAllNotificationsRead,
  } = useQaApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [displayName, setDisplayName] = React.useState(currentTester.display_name);
  const [timezone, setTimezone] = React.useState(currentTester.timezone);
  const [notificationPrefs, setNotificationPrefs] = React.useState(
    currentTester.notification_prefs ?? { email: 'weekly', push: 'realtime' }
  );
  const [feedback, setFeedback] = React.useState('');
  const [errorMessage, setErrorMessage] = React.useState('');
  const activeTab = PROFILE_TABS.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'overview';

  const myBugs = state.bugs.filter((bug) => bug.reporter_id === currentTester.id);
  const myComments = state.comments.filter((comment) => comment.author_id === currentTester.id);
  const myResults = state.testResults.filter((result) => result.tester_id === currentTester.id);
  const myAssignments = state.assignments.filter((assignment) => assignment.tester_id === currentTester.id);
  const openAssignments = myAssignments.filter((assignment) =>
    !['submitted', 'reviewed', 'accepted', 'rejected'].includes(assignment.status)
  );
  const notifications = state.notifications.filter((notification) => notification.tester_id === currentTester.id);
  const unreadCount = notifications.filter((notification) => !notification.is_read).length;
  const contributionItems = React.useMemo(
    () => buildContributionItems({ currentTester, language, state, t }),
    [currentTester, language, state, t]
  );

  React.useEffect(() => {
    setDisplayName(currentTester.display_name);
    setTimezone(currentTester.timezone);
    setNotificationPrefs(currentTester.notification_prefs ?? { email: 'weekly', push: 'realtime' });
  }, [currentTester]);

  function setTab(value) {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', value);
    setSearchParams(nextParams, { replace: true });
  }

  async function handleSaveProfile() {
    setFeedback('');
    setErrorMessage('');

    const result = await updateProfile({
      display_name: displayName,
      timezone,
    });

    if (!result.ok) {
      setErrorMessage(result.error ?? t('common:messages.saveFailed'));
      return;
    }

    setFeedback(t('dashboard:profilePage.messages.profileSaved'));
  }

  async function handleSaveNotifications() {
    setFeedback('');
    setErrorMessage('');

    const result = await updateProfile({
      notification_prefs: notificationPrefs,
    });

    if (!result.ok) {
      setErrorMessage(result.error ?? t('common:messages.saveFailed'));
      return;
    }

    setFeedback(t('dashboard:profilePage.messages.notificationsSaved'));
  }

  async function handleMarkAllRead() {
    setFeedback('');
    setErrorMessage('');
    const result = await markAllNotificationsRead();

    if (!result.ok) {
      setErrorMessage(result.error ?? t('common:messages.saveFailed'));
      return;
    }

    setFeedback(t('dashboard:profilePage.messages.notificationsRead'));
  }

  async function handleMarkRead(notificationId) {
    setFeedback('');
    setErrorMessage('');

    const result = await markNotificationRead(notificationId, true);

    if (!result.ok) {
      setErrorMessage(result.error ?? t('common:messages.saveFailed'));
      return;
    }

    setFeedback(t('dashboard:profilePage.messages.notificationsRead'));
  }

  return (
    <PageShell title={t('dashboard:profilePage.title')} description={t('dashboard:profilePage.copy')}>
      <div className="space-y-6">
        {feedback ? <p className="text-sm text-emerald-300">{feedback}</p> : null}
        {errorMessage ? <p className="text-sm text-rose-300">{errorMessage}</p> : null}

        <div className="grid gap-4 md:grid-cols-4">
          <div className="qa-surface-soft rounded-[1.25rem] p-4">
            <p className="qa-kicker text-muted-foreground">{t('common:labels.bugs')}</p>
            <p className="qa-heading mt-2 text-3xl font-bold">
              {formatNumber(myBugs.length, language)}
            </p>
          </div>
          <div className="qa-surface-soft rounded-[1.25rem] p-4">
            <p className="qa-kicker text-muted-foreground">{t('dashboard:profilePage.stats.cases')}</p>
            <p className="qa-heading mt-2 text-3xl font-bold">
              {formatNumber(myResults.length, language)}
            </p>
          </div>
          <div className="qa-surface-soft rounded-[1.25rem] p-4">
            <p className="qa-kicker text-muted-foreground">{t('dashboard:profilePage.stats.comments')}</p>
            <p className="qa-heading mt-2 text-3xl font-bold">
              {formatNumber(myComments.length, language)}
            </p>
          </div>
          <div className="qa-surface-soft rounded-[1.25rem] p-4">
            <p className="qa-kicker text-muted-foreground">{t('dashboard:profilePage.stats.unread')}</p>
            <p className="qa-heading mt-2 text-3xl font-bold">
              {formatNumber(unreadCount, language)}
            </p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setTab} className="space-y-6">
          <TabsList className="qa-nav-pill h-auto w-full flex-wrap justify-start rounded-[1.2rem] bg-white/[0.03] p-1">
            <TabsTrigger value="overview" className="rounded-[0.95rem] px-4 py-2.5 data-[state=active]:bg-white data-[state=active]:text-slate-950">
              <UserRound className="mr-2 h-4 w-4" />
              {t('dashboard:profilePage.tabs.overview')}
            </TabsTrigger>
            <TabsTrigger value="contributions" className="rounded-[0.95rem] px-4 py-2.5 data-[state=active]:bg-white data-[state=active]:text-slate-950">
              <History className="mr-2 h-4 w-4" />
              {t('dashboard:profilePage.tabs.contributions')}
            </TabsTrigger>
            <TabsTrigger value="notifications" className="rounded-[0.95rem] px-4 py-2.5 data-[state=active]:bg-white data-[state=active]:text-slate-950">
              <Bell className="mr-2 h-4 w-4" />
              {t('dashboard:profilePage.tabs.notifications')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
              <SectionCard
                title={t('dashboard:profilePage.identityTitle')}
                description={t('dashboard:profilePage.identityCopy')}
              >
                <div className="flex items-center gap-4">
                  <ProfileAvatar tester={currentTester} className="h-20 w-20" />
                  <div>
                    <p className="qa-heading text-3xl font-bold">{currentTester.display_name}</p>
                    <p className="text-sm text-muted-foreground">{currentTester.email}</p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {t(`common:levels.${currentTester.level}`)}
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold">{t('common:labels.displayName')}</label>
                    <Input
                      className="h-12 rounded-2xl border-white/10 bg-white/5"
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold">{t('common:labels.timezone')}</label>
                    <Input
                      className="h-12 rounded-2xl border-white/10 bg-white/5"
                      value={timezone}
                      onChange={(event) => setTimezone(event.target.value)}
                    />
                  </div>
                  <Button className="rounded-full" onClick={handleSaveProfile}>
                    {t('common:actions.save')}
                  </Button>
                </div>
              </SectionCard>

              <SectionCard
                title={t('dashboard:profilePage.badgesTitle')}
                description={t('dashboard:profilePage.badgesCopy')}
              >
                <div className="flex flex-wrap gap-2">
                  {(currentTester.badges ?? []).length ? (
                    currentTester.badges.map((badgeId) => (
                      <StatusPill key={badgeId} tone="verified">
                        {t(`common:badges.${badgeId}`)}
                      </StatusPill>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {t('dashboard:profilePage.emptyBadges')}
                    </p>
                  )}
                </div>

                <div className="mt-6 grid gap-3 md:grid-cols-2">
                  <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                      {t('common:labels.language')}
                    </p>
                    <p className="mt-2 font-semibold">
                      {currentTester.preferred_language.toUpperCase()}
                    </p>
                  </div>
                  <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                      {t('common:labels.country')}
                    </p>
                    <p className="mt-2 font-semibold">{currentTester.country}</p>
                  </div>
                  <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4 md:col-span-2">
                    <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                      {t('common:labels.testingTypes')}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {currentTester.testing_types.map((typeId) => (
                        <StatusPill key={typeId} tone="medium">
                          {t(`common:testingTypes.${typeId}`)}
                        </StatusPill>
                      ))}
                    </div>
                  </div>
                </div>
              </SectionCard>
            </div>
          </TabsContent>

          <TabsContent value="contributions" className="space-y-6">
            <div className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
              <SectionCard
                title={t('dashboard:profilePage.openWorkTitle')}
                description={t('dashboard:profilePage.openWorkCopy')}
              >
                <div className="space-y-3">
                  {openAssignments.length ? (
                    openAssignments.map((assignment) => {
                      const campaign = state.campaigns.find(
                        (entry) => entry.id === assignment.campaign_id
                      );

                      if (!campaign) {
                        return null;
                      }

                      return (
                        <div key={assignment.id} className="qa-surface-soft rounded-[1.25rem] p-4">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <div className="mb-2 flex flex-wrap gap-2">
                                <StatusPill tone={assignment.status}>
                                  {t(`common:taskStatus.${assignment.status}`)}
                                </StatusPill>
                                {campaign.platforms.map((platform) => (
                                  <StatusPill key={`${assignment.id}-${platform}`} tone="medium">
                                    {t(`common:platforms.${platform}`)}
                                  </StatusPill>
                                ))}
                              </div>
                              <p className="font-semibold">
                                {getLocalizedText(campaign.title, language)}
                              </p>
                              <p className="mt-1 text-sm text-muted-foreground">
                                {formatDateTime(assignment.assigned_at, language)}
                              </p>
                            </div>
                            <Link to={`/qa/campaigns/${campaign.id}/run`}>
                              <Button variant="outline" className="rounded-full border-white/10 bg-white/5">
                                {t('campaigns:runner.resume')}
                              </Button>
                            </Link>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="qa-empty-state rounded-[1.35rem] px-4 py-8 text-sm text-muted-foreground">
                      {t('dashboard:profilePage.emptyWork')}
                    </div>
                  )}
                </div>
              </SectionCard>

              <SectionCard
                title={t('dashboard:profilePage.contributionsTitle')}
                description={t('dashboard:profilePage.contributionsCopy')}
              >
                <div className="space-y-3">
                  {contributionItems.length ? (
                    contributionItems.map((item) => (
                      <div key={item.id} className="qa-surface-soft rounded-[1.25rem] p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <div className="mb-2 flex flex-wrap gap-2">
                              <StatusPill tone={item.tone}>{item.label}</StatusPill>
                              {item.href ? (
                                <Link to={item.href} className="text-xs font-semibold text-muted-foreground hover:text-foreground">
                                  {t('dashboard:profilePage.openItem')}
                                </Link>
                              ) : null}
                            </div>
                            <p className="font-semibold">{item.title}</p>
                            <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.meta}</p>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {formatRelativeTime(item.createdAt, language)}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="qa-empty-state rounded-[1.35rem] px-4 py-8 text-sm text-muted-foreground">
                      {t('dashboard:profilePage.emptyContributions')}
                    </div>
                  )}
                </div>
              </SectionCard>
            </div>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6">
            <div className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
              <SectionCard
                title={t('dashboard:profilePage.notificationSettingsTitle')}
                description={t('dashboard:profilePage.notificationSettingsCopy')}
              >
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold">{t('dashboard:profilePage.emailUpdates')}</label>
                    <select
                      className="qa-select h-12 w-full px-4 text-sm"
                      value={notificationPrefs.email ?? 'weekly'}
                      onChange={(event) =>
                        setNotificationPrefs((previous) => ({
                          ...previous,
                          email: event.target.value,
                        }))
                      }
                    >
                      {NOTIFICATION_OPTIONS.map((preference) => (
                        <option key={preference} value={preference}>
                          {t(`common:notificationPrefs.${preference}`)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold">{t('dashboard:profilePage.pushUpdates')}</label>
                    <select
                      className="qa-select h-12 w-full px-4 text-sm"
                      value={notificationPrefs.push ?? 'realtime'}
                      onChange={(event) =>
                        setNotificationPrefs((previous) => ({
                          ...previous,
                          push: event.target.value,
                        }))
                      }
                    >
                      {NOTIFICATION_OPTIONS.map((preference) => (
                        <option key={preference} value={preference}>
                          {t(`common:notificationPrefs.${preference}`)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Button className="rounded-full" onClick={handleSaveNotifications}>
                    {t('dashboard:profilePage.saveNotifications')}
                  </Button>
                </div>
              </SectionCard>

              <SectionCard
                title={t('dashboard:profilePage.inboxTitle')}
                description={t('dashboard:profilePage.inboxCopy')}
                action={
                  unreadCount ? (
                    <Button
                      variant="outline"
                      className="rounded-full border-white/10 bg-white/5"
                      onClick={handleMarkAllRead}
                    >
                      {t('dashboard:profilePage.markAllRead')}
                    </Button>
                  ) : null
                }
              >
                <div className="space-y-3">
                  {notifications.length ? (
                    notifications.map((notification) => (
                      <div key={notification.id} className="qa-surface-soft rounded-[1.25rem] p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <div className="mb-2 flex flex-wrap gap-2">
                              <StatusPill tone={notification.is_read ? 'medium' : 'verified'}>
                                {notification.is_read
                                  ? t('dashboard:profilePage.read')
                                  : t('dashboard:profilePage.unread')}
                              </StatusPill>
                              <span className="text-xs text-muted-foreground">
                                {formatRelativeTime(notification.created_at, language)}
                              </span>
                            </div>
                            <p className="font-semibold">{notification.title}</p>
                            <p className="mt-1 text-sm leading-6 text-muted-foreground">
                              {notification.body}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            {notification.reference_id ? (
                              <Link to={buildNotificationHref(notification)}>
                                <Button variant="outline" className="rounded-full border-white/10 bg-white/5">
                                  {t('dashboard:profilePage.openItem')}
                                </Button>
                              </Link>
                            ) : null}
                            {!notification.is_read ? (
                              <Button
                                variant="outline"
                                className="rounded-full border-white/10 bg-white/5"
                                onClick={() => handleMarkRead(notification.id)}
                              >
                                {t('dashboard:profilePage.markRead')}
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="qa-empty-state rounded-[1.35rem] px-4 py-8 text-sm text-muted-foreground">
                      {t('dashboard:profilePage.emptyNotifications')}
                    </div>
                  )}
                </div>
              </SectionCard>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </PageShell>
  );
}

function buildContributionItems({ currentTester, language, state, t }) {
  const bugs = state.bugs
    .filter((bug) => bug.reporter_id === currentTester.id)
    .map((bug) => ({
      id: `bug-${bug.id}`,
      label: t('dashboard:profilePage.feed.types.bug'),
      title: bug.title,
      meta: t('dashboard:profilePage.feed.bugMeta', {
        severity: t(`common:severity.${bug.severity}`),
        status: t(`common:bugStatus.${bug.status}`),
      }),
      tone: bug.severity,
      createdAt: bug.created_at,
      href: `/qa/bugs?bugId=${bug.id}`,
    }));

  const comments = state.comments
    .filter((comment) => comment.author_id === currentTester.id)
    .map((comment) => {
      const targetTitle =
        comment.parent_type === 'bug'
          ? state.bugs.find((bug) => bug.id === comment.parent_id)?.title
          : getLocalizedText(
              state.campaigns.find((campaign) => campaign.id === comment.parent_id)?.title,
              language
            ) || t('dashboard:profilePage.feed.fallbackTarget');

      return {
        id: `comment-${comment.id}`,
        label: t('dashboard:profilePage.feed.types.comment'),
        title: targetTitle,
        meta: t('dashboard:profilePage.feed.commentMeta'),
        tone: 'medium',
        createdAt: comment.created_at,
        href: comment.parent_type === 'bug' ? `/qa/bugs?bugId=${comment.parent_id}` : '/qa/campaigns',
      };
    });

  const testResults = state.testResults
    .filter((result) => result.tester_id === currentTester.id)
    .map((result) => {
      const campaign = state.campaigns.find((entry) => entry.id === result.campaign_id);
      const testCase = campaign?.test_cases.find((entry) => entry.id === result.test_case_id);

      return {
        id: `result-${result.id}`,
        label: t('dashboard:profilePage.feed.types.result'),
        title:
          getLocalizedText(testCase?.title, language) ||
          getLocalizedText(campaign?.title, language) ||
          t('dashboard:profilePage.feed.fallbackTarget'),
        meta: t('dashboard:profilePage.feed.resultMeta', {
          status: t(`common:testResultStatus.${result.status}`),
          campaign: getLocalizedText(campaign?.title, language),
        }),
        tone: result.status,
        createdAt: result.submitted_at,
        href: campaign ? `/qa/campaigns/${campaign.id}/run` : '/qa/campaigns',
      };
    });

  const xpEvents = state.xpEvents.map((event) => ({
    id: `xp-${event.id}`,
    label: t('dashboard:profilePage.feed.types.xp'),
    title: `+${formatNumber(event.xp_amount, language)} XP`,
    meta: t(`dashboard:profilePage.xpEvents.${event.event_type}`, {
      defaultValue: t('dashboard:profilePage.xpEvents.default'),
    }),
    tone: 'verified',
    createdAt: event.created_at,
    href: buildXpEventHref(event),
  }));

  return [...bugs, ...comments, ...testResults, ...xpEvents]
    .filter((item) => item.createdAt)
    .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
    .slice(0, 12);
}

function buildNotificationHref(notification) {
  if (notification.reference_type === 'bug' && notification.reference_id) {
    return `/qa/bugs?bugId=${notification.reference_id}`;
  }

  if (notification.reference_type === 'campaign' && notification.reference_id) {
    return `/qa/campaigns/${notification.reference_id}/run`;
  }

  return '/qa/campaigns';
}

function buildXpEventHref(event) {
  if (event.reference_type === 'bug' && event.reference_id) {
    return `/qa/bugs?bugId=${event.reference_id}`;
  }

  if (event.reference_type === 'campaign' && event.reference_id) {
    return `/qa/campaigns/${event.reference_id}/run`;
  }

  return '';
}
