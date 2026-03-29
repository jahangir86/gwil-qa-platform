import React from 'react';
import { useDeferredValue } from 'react';
import { Paperclip, Upload, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PageShell } from '@/qa/components/page-shell';
import { SectionCard } from '@/qa/components/section-card';
import { StatusPill } from '@/qa/components/status-pill';
import { useQaApp } from '@/qa/hooks/use-qa-app';
import {
  BUG_CATEGORIES,
  BUG_SEVERITIES,
  PLATFORMS,
  QA_DRAFT_ID,
  REPRODUCIBILITY_OPTIONS,
} from '@/qa/lib/constants';
import { getLocalizedText } from '@/qa/lib/helpers';
import { clearBugDraft, loadBugDraft, queueBugReport, saveBugDraft } from '@/qa/lib/offline-drafts';

const INITIAL_STEPS = ['', ''];

export function BugReportPage() {
  const { t } = useTranslation(['bugReport', 'common']);
  const { submitBug, findSimilarBugs, currentTester, state, language } = useQaApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = React.useState({
    title: '',
    severity: 'major',
    platform: 'web',
    appVersion: 'unknown',
    category: 'ui_ux',
    stepsToReproduce: INITIAL_STEPS,
    expectedResult: '',
    actualResult: '',
    reproducibility: 'always',
    deviceInfo: {
      device: '',
      browser: navigator.userAgent,
      os: navigator.platform,
    },
    environment: {
      os_version: navigator.platform,
      browser_version: navigator.userAgent,
      network: navigator.onLine
        ? t('bugReport:placeholders.networkDefault')
        : t('bugReport:placeholders.networkOffline'),
      locale: navigator.language,
    },
    attachments: [],
    tags: '',
    consoleLog: '',
    campaignId: '',
    testCaseId: '',
  });
  const [savedMessage, setSavedMessage] = React.useState('');
  const [errorMessage, setErrorMessage] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    loadBugDraft(QA_DRAFT_ID).then((draft) => {
      if (draft?.payload) {
        setForm({
          ...draft.payload,
          campaignId: searchParams.get('campaignId') ?? draft.payload.campaignId ?? '',
          testCaseId: searchParams.get('testCaseId') ?? draft.payload.testCaseId ?? '',
        });
      }
    });
  }, [searchParams]);

  React.useEffect(() => {
    const campaignId = searchParams.get('campaignId');
    const testCaseId = searchParams.get('testCaseId');

    if (!campaignId && !testCaseId) {
      return;
    }

    setForm((previous) => ({
      ...previous,
      campaignId: campaignId ?? previous.campaignId,
      testCaseId: testCaseId ?? previous.testCaseId,
    }));
  }, [searchParams]);

  React.useEffect(() => {
    saveBugDraft({
      id: QA_DRAFT_ID,
      payload: form,
      updatedAt: new Date().toISOString(),
    });
  }, [form]);

  const deferredTitle = useDeferredValue(form.title);
  const similarBugs = findSimilarBugs(deferredTitle);
  const linkedCampaign = state.campaigns.find((campaign) => campaign.id === form.campaignId);
  const linkedTestCase = linkedCampaign?.test_cases.find((testCase) => testCase.id === form.testCaseId);

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function updateStep(index, value) {
    setForm((previous) => ({
      ...previous,
      stepsToReproduce: previous.stepsToReproduce.map((step, stepIndex) =>
        stepIndex === index ? value : step
      ),
    }));
  }

  function appendAttachments(fileList) {
    const nextAttachments = Array.from(fileList || []).map((file) => ({
      id: `${file.name}-${file.lastModified}-${file.size}`,
      name: file.name,
      size: file.size,
      type: file.type,
      file,
    }));

    if (!nextAttachments.length) {
      return;
    }

    setForm((previous) => ({
      ...previous,
      attachments: [...previous.attachments, ...nextAttachments],
    }));
  }

  function removeAttachment(attachmentId) {
    setForm((previous) => ({
      ...previous,
      attachments: previous.attachments.filter((attachment, index) => {
        const candidateId = attachment?.id ?? attachment?.name ?? attachment ?? `${index}`;
        return candidateId !== attachmentId;
      }),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSavedMessage('');
    setErrorMessage('');

    if (!navigator.onLine) {
      const payload = {
        ...form,
        reporterId: currentTester.id,
      };

      await queueBugReport({
        id: `${QA_DRAFT_ID}-queued-${Date.now()}`,
        payload,
      });
      await clearBugDraft(QA_DRAFT_ID);
      setSavedMessage(t('bugReport:messages.offlineSaved'));
      return;
    }

    setIsSubmitting(true);
    const result = await submitBug(form);
    setIsSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error ?? t('common:messages.saveFailed'));
      return;
    }

    await clearBugDraft(QA_DRAFT_ID);
    setSavedMessage(t('bugReport:messages.submitted'));
    navigate('/qa/bugs');
  }

  return (
    <PageShell title={t('bugReport:page.title')} description={t('bugReport:page.copy')}>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_360px]">
        <SectionCard title={t('bugReport:form.title')} description={t('bugReport:form.copy')} eyebrow={t('bugReport:page.title')}>
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2 lg:col-span-2">
                <label className="qa-quiet-label">{t('bugReport:fields.title')}</label>
                <Input
                  className="qa-field h-12"
                  value={form.title}
                  onChange={(event) => updateField('title', event.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="qa-quiet-label">{t('bugReport:fields.severity')}</label>
                <select
                  className="qa-select h-12 px-4 text-sm"
                  value={form.severity}
                  onChange={(event) => updateField('severity', event.target.value)}
                >
                  {BUG_SEVERITIES.map((severity) => (
                    <option key={severity} value={severity}>
                      {t(`common:severity.${severity}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="qa-quiet-label">{t('bugReport:fields.platform')}</label>
                <select
                  className="qa-select h-12 px-4 text-sm"
                  value={form.platform}
                  onChange={(event) => updateField('platform', event.target.value)}
                >
                  {PLATFORMS.map((platform) => (
                    <option key={platform} value={platform}>
                      {t(`common:platforms.${platform}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="qa-quiet-label">{t('bugReport:fields.appVersion')}</label>
                <Input
                  className="qa-field h-12"
                  value={form.appVersion}
                  onChange={(event) => updateField('appVersion', event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="qa-quiet-label">{t('bugReport:fields.category')}</label>
                <select
                  className="qa-select h-12 px-4 text-sm"
                  value={form.category}
                  onChange={(event) => updateField('category', event.target.value)}
                >
                  {BUG_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {t(`common:categories.${category}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
              <div className="space-y-5">
                <div className="qa-surface-soft rounded-[1.35rem] p-4">
                  <label className="qa-quiet-label">{t('bugReport:fields.steps')}</label>
                  <div className="mt-3 space-y-3">
                    {form.stepsToReproduce.map((step, index) => (
                      <Input
                        key={`step-${index}`}
                        className="qa-field h-11"
                        value={step}
                        onChange={(event) => updateStep(index, event.target.value)}
                        placeholder={t('bugReport:placeholders.step', { number: index + 1 })}
                      />
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-full border-white/10 bg-white/5"
                      onClick={() => updateField('stepsToReproduce', [...form.stepsToReproduce, ''])}
                    >
                      {t('bugReport:actions.addStep')}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="qa-quiet-label">{t('bugReport:fields.expectedResult')}</label>
                  <Textarea
                    className="qa-textarea min-h-28 px-4 py-3"
                    value={form.expectedResult}
                    onChange={(event) => updateField('expectedResult', event.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <label className="qa-quiet-label">{t('bugReport:fields.actualResult')}</label>
                  <Textarea
                    className="qa-textarea min-h-32 px-4 py-3"
                    value={form.actualResult}
                    onChange={(event) => updateField('actualResult', event.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('bugReport:fields.reproducibility')}</label>
                    <select
                      className="qa-select h-12 px-4 text-sm"
                      value={form.reproducibility}
                      onChange={(event) => updateField('reproducibility', event.target.value)}
                    >
                      {REPRODUCIBILITY_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {t(`common:reproducibility.${option}`)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('bugReport:fields.tags')}</label>
                    <Input
                      className="qa-field h-12"
                      value={form.tags}
                      onChange={(event) => updateField('tags', event.target.value)}
                      placeholder={t('bugReport:placeholders.tags')}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('bugReport:fields.device')}</label>
                    <Input
                      className="qa-field h-12"
                      value={form.deviceInfo.device}
                      onChange={(event) =>
                        updateField('deviceInfo', { ...form.deviceInfo, device: event.target.value })
                      }
                      placeholder={t('bugReport:placeholders.device')}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('bugReport:fields.network')}</label>
                    <Input
                      className="qa-field h-12"
                      value={form.environment.network}
                      onChange={(event) =>
                        updateField('environment', { ...form.environment, network: event.target.value })
                      }
                      placeholder={t('bugReport:placeholders.network')}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="qa-quiet-label">{t('bugReport:fields.attachments')}</label>
                  <label
                    className="qa-dropzone flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[1.35rem] px-4 py-8 text-center"
                    onPaste={(event) => {
                      const pastedFiles = event.clipboardData?.files;
                      if (pastedFiles?.length) {
                        event.preventDefault();
                        appendAttachments(pastedFiles);
                      }
                    }}
                  >
                    <input
                      type="file"
                      multiple
                      className="sr-only"
                      onChange={(event) => {
                        appendAttachments(event.target.files);
                        event.target.value = '';
                      }}
                    />
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-950">
                      <Upload className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-semibold">{t('bugReport:fields.attachments')}</p>
                      <p className="text-sm text-muted-foreground">{t('bugReport:hints.attachments')}</p>
                    </div>
                  </label>
                  {form.attachments.length ? (
                    <div className="flex flex-wrap gap-2">
                      {form.attachments.map((attachment, index) => {
                        const attachmentId = attachment?.id ?? attachment?.name ?? attachment ?? `${index}`;
                        const attachmentName = attachment?.name ?? attachment;

                        return (
                          <div
                            key={attachmentId}
                            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs"
                          >
                            <Paperclip className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>{attachmentName}</span>
                            <button
                              type="button"
                              className="text-muted-foreground transition hover:text-foreground"
                              onClick={() => removeAttachment(attachmentId)}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <label className="qa-quiet-label">{t('bugReport:fields.consoleLog')}</label>
                  <Textarea
                    className="qa-textarea min-h-28 px-4 py-3"
                    value={form.consoleLog}
                    onChange={(event) => updateField('consoleLog', event.target.value)}
                  />
                </div>
              </div>
            </div>

            {savedMessage ? <p className="text-sm text-emerald-300">{savedMessage}</p> : null}
            {errorMessage ? <p className="text-sm text-rose-300">{errorMessage}</p> : null}

            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={isSubmitting} className="rounded-full px-5">
                {t('bugReport:actions.submit')}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="rounded-full border-white/10 bg-white/5"
                onClick={async () => {
                  await saveBugDraft({
                    id: QA_DRAFT_ID,
                    payload: form,
                    updatedAt: new Date().toISOString(),
                  });
                  setSavedMessage(t('bugReport:messages.savedDraft'));
                }}
              >
                {t('common:actions.saveDraft')}
              </Button>
            </div>
          </form>
        </SectionCard>

        <div className="space-y-6">
          {linkedCampaign ? (
            <SectionCard
              title={t('bugReport:linkedRun.title')}
              description={t('bugReport:linkedRun.copy')}
              eyebrow={t('common:nav.campaigns')}
            >
              <div className="space-y-3">
                <div className="rounded-[1.25rem] border border-white/10 bg-white/[0.03] p-4">
                  <p className="qa-kicker text-muted-foreground">{t('bugReport:linkedRun.campaign')}</p>
                  <p className="mt-2 font-semibold">{getLocalizedText(linkedCampaign.title, language)}</p>
                </div>
                {linkedTestCase ? (
                  <div className="rounded-[1.25rem] border border-white/10 bg-white/[0.03] p-4">
                    <p className="qa-kicker text-muted-foreground">{t('bugReport:linkedRun.testCase')}</p>
                    <p className="mt-2 font-semibold">{getLocalizedText(linkedTestCase.title, language)}</p>
                  </div>
                ) : null}
              </div>
            </SectionCard>
          ) : null}

          <SectionCard title={t('bugReport:tips.title')} description={t('bugReport:page.copy')} eyebrow={t('common:actions.next')}>
            <div className="space-y-3">
              <div className="qa-surface-soft rounded-[1.25rem] p-4 text-sm leading-6 text-muted-foreground">
                {t('bugReport:tips.one')}
              </div>
              <div className="qa-surface-soft rounded-[1.25rem] p-4 text-sm leading-6 text-muted-foreground">
                {t('bugReport:tips.two')}
              </div>
              <div className="qa-surface-soft rounded-[1.25rem] p-4 text-sm leading-6 text-muted-foreground">
                {t('bugReport:tips.three')}
              </div>
            </div>
          </SectionCard>

          <SectionCard title={t('bugReport:similar.title')} description={t('bugReport:similar.copy')} eyebrow={t('common:nav.bugs')}>
            {similarBugs.length === 0 ? (
              <div className="qa-empty-state rounded-[1.25rem] px-4 py-8 text-sm text-muted-foreground">
                {t('bugReport:similar.empty')}
              </div>
            ) : (
              <div className="space-y-3">
                {similarBugs.map((bug) => (
                  <div key={bug.id} className="qa-surface-soft rounded-[1.25rem] p-4">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <StatusPill tone={bug.severity}>{t(`common:severity.${bug.severity}`)}</StatusPill>
                      <StatusPill tone={bug.status}>{t(`common:bugStatus.${bug.status}`)}</StatusPill>
                    </div>
                    <p className="font-semibold">{bug.title}</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{bug.actual_result}</p>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </PageShell>
  );
}
