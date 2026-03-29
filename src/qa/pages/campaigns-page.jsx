import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { PageShell } from '@/qa/components/page-shell';
import { SectionCard } from '@/qa/components/section-card';
import { StatusPill } from '@/qa/components/status-pill';
import { PLATFORMS, PRIORITY_LEVELS, TESTING_TYPE_IDS } from '@/qa/lib/constants';
import { useQaApp } from '@/qa/hooks/use-qa-app';
import { formatDate, formatNumber, getLocalizedText } from '@/qa/lib/helpers';

export function CampaignsPage() {
  const { t } = useTranslation(['campaigns', 'common']);
  const { state, language, pickCampaign, currentTester, createCampaign } = useQaApp();
  const navigate = useNavigate();
  const [filters, setFilters] = React.useState({
    platform: 'all',
    priority: 'all',
    testingType: 'all',
  });
  const [draftCampaign, setDraftCampaign] = React.useState({
    titleEn: '',
    titleRu: '',
    titleHi: '',
    descriptionEn: '',
    descriptionRu: '',
    descriptionHi: '',
    appVersion: '',
    priority: 'medium',
    platform: 'web',
  });
  const [builderFeedback, setBuilderFeedback] = React.useState('');
  const [builderError, setBuilderError] = React.useState('');
  const [isCreating, setIsCreating] = React.useState(false);
  const myAssignments = React.useMemo(
    () =>
      new Map(
        state.assignments
          .filter((assignment) => assignment.tester_id === currentTester?.id)
          .map((assignment) => [assignment.campaign_id, assignment])
      ),
    [currentTester?.id, state.assignments]
  );

  const filteredCampaigns = state.campaigns.filter((campaign) => {
    const matchesPlatform = filters.platform === 'all' || campaign.platforms.includes(filters.platform);
    const matchesPriority = filters.priority === 'all' || campaign.priority === filters.priority;
    const matchesTestingType =
      filters.testingType === 'all' || campaign.testing_types.includes(filters.testingType);

    return matchesPlatform && matchesPriority && matchesTestingType;
  });

  async function handleOpenCampaign(campaignId) {
    const existingAssignment = myAssignments.get(campaignId);

    if (!existingAssignment) {
      const result = await pickCampaign(campaignId);

      if (!result.ok) {
        return;
      }
    }

    navigate(`/qa/campaigns/${campaignId}/run`);
  }

  async function handleCreateCampaign() {
    setBuilderFeedback('');
    setBuilderError('');
    setIsCreating(true);

    const result = await createCampaign({
      title: {
        en: draftCampaign.titleEn,
        ru: draftCampaign.titleRu || draftCampaign.titleEn,
        hi: draftCampaign.titleHi || draftCampaign.titleEn,
      },
      description: {
        en: draftCampaign.descriptionEn,
        ru: draftCampaign.descriptionRu || draftCampaign.descriptionEn,
        hi: draftCampaign.descriptionHi || draftCampaign.descriptionEn,
      },
      platforms: [draftCampaign.platform],
      appVersion: draftCampaign.appVersion.trim(),
      testingTypes: ['manual_functional'],
      priority: draftCampaign.priority,
      status: 'active',
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      maxTesters: 12,
      languages: ['en', 'ru', 'hi'],
      estimateMinutes: 20,
      testCases: [],
    });

    setIsCreating(false);

    if (!result.ok) {
      setBuilderError(result.error ?? t('common:messages.saveFailed'));
      return;
    }

    setDraftCampaign({
      titleEn: '',
      titleRu: '',
      titleHi: '',
      descriptionEn: '',
      descriptionRu: '',
      descriptionHi: '',
      appVersion: '',
      priority: 'medium',
      platform: 'web',
    });
    setBuilderFeedback(t('campaigns:builder.created'));
  }

  return (
    <PageShell title={t('campaigns:page.title')} description={t('campaigns:page.copy')}>
      <div className="space-y-6">
        <SectionCard title={t('campaigns:filters.title')} description={t('campaigns:filters.copy')} eyebrow={t('campaigns:filters.title')}>
          <div className="grid gap-4 md:grid-cols-3">
            <select
              className="qa-select h-12 px-4 text-sm"
              value={filters.platform}
              onChange={(event) => setFilters((previous) => ({ ...previous, platform: event.target.value }))}
            >
              <option value="all">{t('campaigns:filters.allPlatforms')}</option>
              {PLATFORMS.map((platform) => (
                <option key={platform} value={platform}>
                  {t(`common:platforms.${platform}`)}
                </option>
              ))}
            </select>
            <select
              className="qa-select h-12 px-4 text-sm"
              value={filters.priority}
              onChange={(event) => setFilters((previous) => ({ ...previous, priority: event.target.value }))}
            >
              <option value="all">{t('campaigns:filters.allPriorities')}</option>
              {PRIORITY_LEVELS.map((priority) => (
                <option key={priority} value={priority}>
                  {t(`common:priority.${priority}`)}
                </option>
              ))}
            </select>
            <select
              className="qa-select h-12 px-4 text-sm"
              value={filters.testingType}
              onChange={(event) => setFilters((previous) => ({ ...previous, testingType: event.target.value }))}
            >
              <option value="all">{t('campaigns:filters.allTypes')}</option>
              {TESTING_TYPE_IDS.map((typeId) => (
                <option key={typeId} value={typeId}>
                  {t(`common:testingTypes.${typeId}`)}
                </option>
              ))}
            </select>
          </div>
        </SectionCard>

        <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <SectionCard title={t('campaigns:list.title')} description={t('campaigns:list.copy')} eyebrow={t('common:nav.campaigns')}>
            <div className="space-y-4">
              {filteredCampaigns.length ? (
                filteredCampaigns.map((campaign) => {
                  const assignment = myAssignments.get(campaign.id);

                  return (
                    <div key={campaign.id} className="qa-surface-soft rounded-[1.35rem] p-5">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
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
                            <h2 className="qa-heading text-2xl font-bold">{getLocalizedText(campaign.title, language)}</h2>
                            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                              {getLocalizedText(campaign.description, language)}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {campaign.testing_types.map((typeId) => (
                              <span key={`${campaign.id}-${typeId}`} className="rounded-full bg-white/10 px-3 py-1 text-xs text-muted-foreground">
                                {t(`common:testingTypes.${typeId}`)}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="min-w-[160px] space-y-3">
                          <div className="rounded-[1.1rem] border border-white/10 bg-white/[0.03] p-3 text-sm text-muted-foreground">
                            <p>{t('campaigns:list.deadline')}: {formatDate(campaign.deadline, language) || t('campaigns:runner.noDeadline')}</p>
                            <p className="mt-1">{t('campaigns:list.testers')}: {formatNumber(campaign.testers_joined, language)}</p>
                            <p className="mt-1">{t('campaigns:list.estimate')}: {campaign.estimate_minutes}m</p>
                          </div>
                          <Button className="w-full rounded-full" onClick={() => handleOpenCampaign(campaign.id)}>
                            {assignment ? t('campaigns:runner.resume') : t('common:actions.pickUp')}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="qa-empty-state rounded-[1.35rem] px-4 py-8 text-sm text-muted-foreground">
                  {t('campaigns:list.empty')}
                </div>
              )}
            </div>
          </SectionCard>

          {currentTester?.is_admin ? (
            <SectionCard title={t('campaigns:builder.title')} description={t('campaigns:builder.copy')} eyebrow={t('common:nav.admin')}>
              <div className="grid gap-3">
                {builderFeedback ? <p className="text-sm text-emerald-300">{builderFeedback}</p> : null}
                {builderError ? <p className="text-sm text-rose-300">{builderError}</p> : null}
                <input
                  className="qa-field h-11 px-4 text-sm"
                  placeholder={t('campaigns:builder.fields.titleEn')}
                  value={draftCampaign.titleEn}
                  onChange={(event) => setDraftCampaign((previous) => ({ ...previous, titleEn: event.target.value }))}
                />
                <input
                  className="qa-field h-11 px-4 text-sm"
                  placeholder={t('campaigns:builder.fields.titleRu')}
                  value={draftCampaign.titleRu}
                  onChange={(event) => setDraftCampaign((previous) => ({ ...previous, titleRu: event.target.value }))}
                />
                <input
                  className="qa-field h-11 px-4 text-sm"
                  placeholder={t('campaigns:builder.fields.titleHi')}
                  value={draftCampaign.titleHi}
                  onChange={(event) => setDraftCampaign((previous) => ({ ...previous, titleHi: event.target.value }))}
                />
                <textarea
                  className="qa-textarea min-h-24 px-4 py-3 text-sm"
                  placeholder={t('campaigns:builder.fields.descriptionEn')}
                  value={draftCampaign.descriptionEn}
                  onChange={(event) => setDraftCampaign((previous) => ({ ...previous, descriptionEn: event.target.value }))}
                />
                <input
                  className="qa-field h-11 px-4 text-sm"
                  placeholder={t('campaigns:builder.fields.appVersion')}
                  value={draftCampaign.appVersion}
                  onChange={(event) => setDraftCampaign((previous) => ({ ...previous, appVersion: event.target.value }))}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    className="qa-select h-11 px-4 text-sm"
                    value={draftCampaign.priority}
                    onChange={(event) => setDraftCampaign((previous) => ({ ...previous, priority: event.target.value }))}
                  >
                    {PRIORITY_LEVELS.map((priority) => (
                      <option key={priority} value={priority}>
                        {t(`common:priority.${priority}`)}
                      </option>
                    ))}
                  </select>
                  <select
                    className="qa-select h-11 px-4 text-sm"
                    value={draftCampaign.platform}
                    onChange={(event) => setDraftCampaign((previous) => ({ ...previous, platform: event.target.value }))}
                  >
                    {PLATFORMS.map((platform) => (
                      <option key={platform} value={platform}>
                        {t(`common:platforms.${platform}`)}
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  className="rounded-full"
                  disabled={isCreating || !draftCampaign.titleEn.trim() || !draftCampaign.descriptionEn.trim()}
                  onClick={handleCreateCampaign}
                >
                  {t('campaigns:builder.action')}
                </Button>
              </div>
            </SectionCard>
          ) : null}
        </div>
      </div>
    </PageShell>
  );
}
