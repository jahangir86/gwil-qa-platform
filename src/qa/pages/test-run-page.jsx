import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { PageShell } from '@/qa/components/page-shell';
import { SectionCard } from '@/qa/components/section-card';
import { StatusPill } from '@/qa/components/status-pill';
import { TEST_RESULT_STATUSES } from '@/qa/lib/constants';
import { useQaApp } from '@/qa/hooks/use-qa-app';
import { formatDate, formatNumber, getLocalizedText } from '@/qa/lib/helpers';

export function TestRunPage() {
  const { t } = useTranslation(['campaigns', 'common']);
  const { campaignId } = useParams();
  const {
    currentTester,
    state,
    language,
    pickCampaign,
    updateAssignmentStatus,
    submitTestResult,
  } = useQaApp();
  const [draftResults, setDraftResults] = React.useState({});
  const [assignmentNotes, setAssignmentNotes] = React.useState('');
  const [isPickingUp, setIsPickingUp] = React.useState(false);
  const [isStarting, setIsStarting] = React.useState(false);
  const [isSubmittingRun, setIsSubmittingRun] = React.useState(false);
  const [savingCaseId, setSavingCaseId] = React.useState('');
  const [feedback, setFeedback] = React.useState('');
  const [errorMessage, setErrorMessage] = React.useState('');

  const campaign = state.campaigns.find((entry) => entry.id === campaignId) ?? null;
  const assignment =
    state.assignments.find(
      (entry) => entry.campaign_id === campaignId && entry.tester_id === currentTester?.id
    ) ?? null;
  const existingResults = state.testResults.filter(
    (entry) => entry.campaign_id === campaignId && entry.tester_id === currentTester?.id
  );
  const existingResultMap = React.useMemo(
    () => new Map(existingResults.map((entry) => [entry.test_case_id, entry])),
    [existingResults]
  );
  const completedCount = campaign?.test_cases.filter((testCase) => existingResultMap.has(testCase.id)).length ?? 0;
  const totalCases = campaign?.test_cases.length ?? 0;
  const completion = totalCases ? Math.round((completedCount / totalCases) * 100) : 0;
  const isLocked = ['reviewed', 'accepted', 'rejected'].includes(assignment?.status ?? '');

  React.useEffect(() => {
    if (!campaign) {
      return;
    }

    setDraftResults((previous) => {
      const next = { ...previous };

      campaign.test_cases.forEach((testCase) => {
        const existing = existingResultMap.get(testCase.id);
        next[testCase.id] = {
          status: existing?.status ?? previous[testCase.id]?.status ?? 'pass',
          actualResult: existing?.actual_result ?? previous[testCase.id]?.actualResult ?? '',
          resultId: existing?.id ?? previous[testCase.id]?.resultId ?? null,
        };
      });

      return next;
    });
  }, [campaign, existingResultMap]);

  React.useEffect(() => {
    setAssignmentNotes(assignment?.notes ?? '');
  }, [assignment?.id, assignment?.notes]);

  function updateDraft(testCaseId, patch) {
    setDraftResults((previous) => ({
      ...previous,
      [testCaseId]: {
        ...previous[testCaseId],
        ...patch,
      },
    }));
  }

  async function handlePickUp() {
    if (!campaign) {
      return;
    }

    setIsPickingUp(true);
    setFeedback('');
    setErrorMessage('');
    const result = await pickCampaign(campaign.id);
    setIsPickingUp(false);

    if (!result.ok) {
      setErrorMessage(result.error ?? t('common:messages.saveFailed'));
      return;
    }

    setFeedback(t('campaigns:runner.messages.picked'));
  }

  async function handleStartRun() {
    if (!assignment) {
      return;
    }

    setIsStarting(true);
    setFeedback('');
    setErrorMessage('');
    const result = await updateAssignmentStatus(assignment.id, 'in_progress', assignmentNotes);
    setIsStarting(false);

    if (!result.ok) {
      setErrorMessage(result.error ?? t('common:messages.saveFailed'));
      return;
    }

    setFeedback(t('campaigns:runner.messages.started'));
  }

  async function handleSaveCase(testCaseId) {
    if (!campaign || !assignment) {
      return;
    }

    setSavingCaseId(testCaseId);
    setFeedback('');
    setErrorMessage('');

    if (assignment.status === 'not_started') {
      const startResult = await updateAssignmentStatus(assignment.id, 'in_progress', assignmentNotes);
      if (!startResult.ok) {
        setSavingCaseId('');
        setErrorMessage(startResult.error ?? t('common:messages.saveFailed'));
        return;
      }
    }

    const draft = draftResults[testCaseId] ?? {};
    const result = await submitTestResult({
      resultId: draft.resultId,
      testCaseId,
      campaignId: campaign.id,
      status: draft.status ?? 'pass',
      actualResult: draft.actualResult ?? '',
      attachments: [],
      deviceInfo: {
        platforms: campaign.platforms,
      },
    });

    setSavingCaseId('');

    if (!result.ok) {
      setErrorMessage(result.error ?? t('common:messages.saveFailed'));
      return;
    }

    updateDraft(testCaseId, { resultId: result.id });
    setFeedback(t('campaigns:runner.messages.saved'));
  }

  async function handleSubmitRun() {
    if (!assignment) {
      return;
    }

    setIsSubmittingRun(true);
    setFeedback('');
    setErrorMessage('');
    const result = await updateAssignmentStatus(assignment.id, 'submitted', assignmentNotes);
    setIsSubmittingRun(false);

    if (!result.ok) {
      setErrorMessage(result.error ?? t('common:messages.saveFailed'));
      return;
    }

    setFeedback(t('campaigns:runner.messages.submitted'));
  }

  if (!campaign) {
    return (
      <PageShell
        title={t('campaigns:runner.missingTitle')}
        description={t('campaigns:runner.missingCopy')}
      >
        <SectionCard
          title={t('campaigns:runner.missingTitle')}
          description={t('campaigns:runner.missingCopy')}
        >
          <Link to="/qa/campaigns">
            <Button className="rounded-full">{t('campaigns:runner.back')}</Button>
          </Link>
        </SectionCard>
      </PageShell>
    );
  }

  return (
    <PageShell
      title={getLocalizedText(campaign.title, language)}
      description={t('campaigns:runner.copy')}
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.18fr)_360px]">
        <SectionCard
          title={t('campaigns:runner.testCasesTitle')}
          description={t('campaigns:runner.testCasesCopy')}
          eyebrow={t('common:nav.campaigns')}
          action={
            <Link to="/qa/campaigns">
              <Button variant="outline" className="rounded-full border-white/10 bg-white/5">
                {t('campaigns:runner.back')}
              </Button>
            </Link>
          }
        >
          {feedback ? <p className="mb-4 text-sm text-emerald-300">{feedback}</p> : null}
          {errorMessage ? <p className="mb-4 text-sm text-rose-300">{errorMessage}</p> : null}

          {campaign.test_cases.length ? (
            <div className="space-y-4">
              {campaign.test_cases.map((testCase, index) => {
                const draft = draftResults[testCase.id] ?? { status: 'pass', actualResult: '' };
                const savedResult = existingResultMap.get(testCase.id);

                return (
                  <div key={testCase.id} className="qa-surface-soft rounded-[1.4rem] p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusPill tone="medium">
                            {t('campaigns:runner.caseNumber', { number: index + 1 })}
                          </StatusPill>
                          {savedResult ? (
                            <StatusPill tone={savedResult.status}>
                              {t(`common:testResultStatus.${savedResult.status}`)}
                            </StatusPill>
                          ) : null}
                        </div>

                        <div>
                          <h2 className="qa-heading text-2xl font-bold">
                            {getLocalizedText(testCase.title, language)}
                          </h2>
                        </div>

                        <div className="space-y-4">
                          {testCase.steps.map((step) => (
                            <div key={`${testCase.id}-${step.step_number}`} className="rounded-[1.1rem] border border-white/10 bg-black/20 p-4">
                              <p className="text-sm font-semibold text-foreground">
                                {step.step_number}. {getLocalizedText(step.instruction, language)}
                              </p>
                              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                <span className="font-semibold text-foreground">
                                  {t('campaigns:runner.expected')}:
                                </span>{' '}
                                {getLocalizedText(step.expected_result, language)}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="w-full max-w-[320px] space-y-3">
                        <div className="space-y-2">
                          <label className="qa-quiet-label">{t('campaigns:runner.resultStatus')}</label>
                          <select
                            className="qa-select h-12 w-full px-4 text-sm"
                            value={draft.status}
                            disabled={isLocked}
                            onChange={(event) =>
                              updateDraft(testCase.id, { status: event.target.value })
                            }
                          >
                            {TEST_RESULT_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {t(`common:testResultStatus.${status}`)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-2">
                          <label className="qa-quiet-label">{t('campaigns:runner.actual')}</label>
                          <Textarea
                            className="qa-textarea min-h-28 px-4 py-3"
                            value={draft.actualResult}
                            disabled={isLocked}
                            placeholder={t('campaigns:runner.actualPlaceholder')}
                            onChange={(event) =>
                              updateDraft(testCase.id, { actualResult: event.target.value })
                            }
                          />
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Button
                            className="rounded-full"
                            disabled={!assignment || isLocked || savingCaseId === testCase.id}
                            onClick={() => handleSaveCase(testCase.id)}
                          >
                            {savingCaseId === testCase.id
                              ? t('campaigns:runner.saving')
                              : savedResult
                                ? t('campaigns:runner.updateResult')
                                : t('campaigns:runner.saveResult')}
                          </Button>
                          <Link
                            to={`/qa/report?campaignId=${campaign.id}&testCaseId=${testCase.id}`}
                          >
                            <Button
                              variant="outline"
                              className="rounded-full border-white/10 bg-white/5"
                            >
                              {t('campaigns:runner.reportBug')}
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="qa-empty-state rounded-[1.35rem] px-4 py-8 text-sm text-muted-foreground">
              {t('campaigns:runner.emptyCases')}
            </div>
          )}
        </SectionCard>

        <div className="space-y-6">
          <SectionCard
            title={t('campaigns:runner.summaryTitle')}
            description={t('campaigns:runner.summaryCopy')}
            eyebrow={t('campaigns:runner.progressLabel')}
          >
            <div className="space-y-4">
              <div className="rounded-[1.2rem] border border-white/10 bg-white/[0.03] p-4">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span>{t('campaigns:runner.completion', { done: formatNumber(completedCount, language), total: formatNumber(totalCases, language) })}</span>
                  <span>{completion}%</span>
                </div>
                <Progress value={completion} className="h-2 bg-white/10" />
              </div>

              <div className="grid gap-3">
                <div className="rounded-[1.2rem] border border-white/10 bg-white/[0.03] p-4">
                  <p className="qa-kicker text-muted-foreground">{t('campaigns:runner.assignmentStatus')}</p>
                  <div className="mt-2">
                    <StatusPill tone={assignment?.status ?? 'not_started'}>
                      {t(`common:taskStatus.${assignment?.status ?? 'not_started'}`)}
                    </StatusPill>
                  </div>
                </div>

                <div className="rounded-[1.2rem] border border-white/10 bg-white/[0.03] p-4">
                  <p className="qa-kicker text-muted-foreground">{t('campaigns:runner.platforms')}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {campaign.platforms.map((platform) => (
                      <StatusPill key={`${campaign.id}-${platform}`} tone="medium">
                        {t(`common:platforms.${platform}`)}
                      </StatusPill>
                    ))}
                  </div>
                </div>

                <div className="rounded-[1.2rem] border border-white/10 bg-white/[0.03] p-4">
                  <p className="qa-kicker text-muted-foreground">{t('campaigns:runner.testingTypes')}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {campaign.testing_types.map((typeId) => (
                      <StatusPill key={`${campaign.id}-${typeId}`} tone="medium">
                        {t(`common:testingTypes.${typeId}`)}
                      </StatusPill>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[1.2rem] border border-white/10 bg-white/[0.03] p-4">
                    <p className="qa-kicker text-muted-foreground">{t('campaigns:list.deadline')}</p>
                    <p className="mt-2 font-semibold">
                      {formatDate(campaign.deadline, language) || t('campaigns:runner.noDeadline')}
                    </p>
                  </div>
                  <div className="rounded-[1.2rem] border border-white/10 bg-white/[0.03] p-4">
                    <p className="qa-kicker text-muted-foreground">{t('campaigns:list.estimate')}</p>
                    <p className="mt-2 font-semibold">{campaign.estimate_minutes}m</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="qa-quiet-label">{t('campaigns:runner.notes')}</label>
                <Textarea
                  className="qa-textarea min-h-32 px-4 py-3"
                  value={assignmentNotes}
                  disabled={isLocked}
                  placeholder={t('campaigns:runner.notesPlaceholder')}
                  onChange={(event) => setAssignmentNotes(event.target.value)}
                />
              </div>

              {!assignment ? (
                <Button
                  className="w-full rounded-full"
                  disabled={isPickingUp}
                  onClick={handlePickUp}
                >
                  {isPickingUp ? t('campaigns:runner.picking') : t('common:actions.pickUp')}
                </Button>
              ) : assignment.status === 'not_started' ? (
                <Button
                  className="w-full rounded-full"
                  disabled={isStarting}
                  onClick={handleStartRun}
                >
                  {isStarting ? t('campaigns:runner.starting') : t('campaigns:runner.start')}
                </Button>
              ) : assignment.status === 'submitted' ? (
                <Button className="w-full rounded-full" disabled>
                  {t('common:taskStatus.submitted')}
                </Button>
              ) : (
                <Button
                  className="w-full rounded-full"
                  disabled={
                    isLocked ||
                    isSubmittingRun ||
                    (totalCases > 0 && completedCount < totalCases)
                  }
                  onClick={handleSubmitRun}
                >
                  {isSubmittingRun
                    ? t('campaigns:runner.submitting')
                    : t('campaigns:runner.submit')}
                </Button>
              )}

              {isLocked ? (
                <p className="text-sm text-muted-foreground">{t('campaigns:runner.locked')}</p>
              ) : null}
            </div>
          </SectionCard>
        </div>
      </div>
    </PageShell>
  );
}
