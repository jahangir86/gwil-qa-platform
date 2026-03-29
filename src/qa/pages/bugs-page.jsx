import React from 'react';
import ReactMarkdown from 'react-markdown';
import { MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { PageShell } from '@/qa/components/page-shell';
import { ProfileAvatar } from '@/qa/components/profile-avatar';
import { SectionCard } from '@/qa/components/section-card';
import { StatusPill } from '@/qa/components/status-pill';
import { BUG_CATEGORIES, BUG_SEVERITIES, BUG_STATUSES, PLATFORMS } from '@/qa/lib/constants';
import { useQaApp } from '@/qa/hooks/use-qa-app';
import { formatDateTime } from '@/qa/lib/helpers';

export function BugsPage() {
  const { t } = useTranslation(['bugReport', 'common']);
  const { state, language, addComment, updateBugStatus, currentTester } = useQaApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedBugId, setSelectedBugId] = React.useState(
    searchParams.get('bugId') ?? state.bugs[0]?.id ?? null
  );
  const [commentBody, setCommentBody] = React.useState('');
  const [feedback, setFeedback] = React.useState('');
  const [errorMessage, setErrorMessage] = React.useState('');
  const [isSaving, setIsSaving] = React.useState(false);
  const [filters, setFilters] = React.useState({
    severity: 'all',
    platform: 'all',
    category: 'all',
    status: 'all',
  });

  const filteredBugs = state.bugs.filter((bug) => {
    return (
      (filters.severity === 'all' || bug.severity === filters.severity) &&
      (filters.platform === 'all' || bug.platform === filters.platform) &&
      (filters.category === 'all' || bug.category === filters.category) &&
      (filters.status === 'all' || bug.status === filters.status)
    );
  });

  const selectedBug = filteredBugs.find((bug) => bug.id === selectedBugId) ?? filteredBugs[0];
  const comments = state.comments.filter(
    (comment) => comment.parent_type === 'bug' && comment.parent_id === selectedBug?.id
  );

  React.useEffect(() => {
    const bugIdFromUrl = searchParams.get('bugId');

    if (bugIdFromUrl && bugIdFromUrl !== selectedBugId) {
      setSelectedBugId(bugIdFromUrl);
      return;
    }

    if (!bugIdFromUrl && state.bugs[0]?.id && !selectedBugId) {
      setSelectedBugId(state.bugs[0].id);
    }
  }, [searchParams, selectedBugId, state.bugs]);

  React.useEffect(() => {
    if (!selectedBug?.id) {
      return;
    }

    if (searchParams.get('bugId') === selectedBug.id) {
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('bugId', selectedBug.id);
    setSearchParams(nextParams, { replace: true });
  }, [searchParams, selectedBug?.id, setSearchParams]);

  async function handleStatusChange(status) {
    if (!selectedBug) {
      return;
    }

    setFeedback('');
    setErrorMessage('');
    setIsSaving(true);
    const result = await updateBugStatus(selectedBug.id, status);
    setIsSaving(false);

    if (!result.ok) {
      setErrorMessage(result.error ?? t('common:messages.saveFailed'));
      return;
    }

    setFeedback(t(`common:bugStatus.${status}`));
  }

  async function handleAddComment() {
    if (!selectedBug) {
      return;
    }

    setFeedback('');
    setErrorMessage('');
    setIsSaving(true);
    const result = await addComment({
      parentType: 'bug',
      parentId: selectedBug.id,
      body: commentBody,
    });
    setIsSaving(false);

    if (!result.ok) {
      setErrorMessage(result.error ?? t('common:messages.saveFailed'));
      return;
    }

    setCommentBody('');
    setFeedback(t('bugReport:comments.posted'));
  }

  return (
    <PageShell title={t('bugReport:list.title')} description={t('bugReport:list.copy')}>
      <div className="space-y-6">
        {feedback ? <p className="text-sm text-emerald-300">{feedback}</p> : null}
        {errorMessage ? <p className="text-sm text-rose-300">{errorMessage}</p> : null}

        <SectionCard title={t('bugReport:list.filtersTitle')} description={t('bugReport:list.filtersCopy')} eyebrow={t('bugReport:list.filtersTitle')}>
          <div className="grid gap-4 md:grid-cols-4">
            <select className="qa-select h-12 px-4 text-sm" value={filters.severity} onChange={(event) => setFilters((previous) => ({ ...previous, severity: event.target.value }))}>
              <option value="all">{t('bugReport:list.allSeverity')}</option>
              {BUG_SEVERITIES.map((severity) => (
                <option key={severity} value={severity}>
                  {t(`common:severity.${severity}`)}
                </option>
              ))}
            </select>
            <select className="qa-select h-12 px-4 text-sm" value={filters.platform} onChange={(event) => setFilters((previous) => ({ ...previous, platform: event.target.value }))}>
              <option value="all">{t('bugReport:list.allPlatforms')}</option>
              {PLATFORMS.map((platform) => (
                <option key={platform} value={platform}>
                  {t(`common:platforms.${platform}`)}
                </option>
              ))}
            </select>
            <select className="qa-select h-12 px-4 text-sm" value={filters.category} onChange={(event) => setFilters((previous) => ({ ...previous, category: event.target.value }))}>
              <option value="all">{t('bugReport:list.allCategories')}</option>
              {BUG_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {t(`common:categories.${category}`)}
                </option>
              ))}
            </select>
            <select className="qa-select h-12 px-4 text-sm" value={filters.status} onChange={(event) => setFilters((previous) => ({ ...previous, status: event.target.value }))}>
              <option value="all">{t('bugReport:list.allStatuses')}</option>
              {BUG_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t(`common:bugStatus.${status}`)}
                </option>
              ))}
            </select>
          </div>
        </SectionCard>

        <div className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
          <SectionCard title={t('bugReport:list.bugsTitle')} description={t('bugReport:list.bugsCopy')} eyebrow={t('common:nav.bugs')}>
            <div className="space-y-3">
              {filteredBugs.length ? (
                filteredBugs.map((bug) => (
                  <button
                    key={bug.id}
                    type="button"
                    className={`w-full rounded-[1.25rem] border p-4 text-left ${
                      selectedBug?.id === bug.id
                        ? 'border-pink-400/30 bg-pink-500/10'
                        : 'border-white/10 bg-white/[0.03]'
                    }`}
                    onClick={() => {
                      setSelectedBugId(bug.id);
                      const nextParams = new URLSearchParams(searchParams);
                      nextParams.set('bugId', bug.id);
                      setSearchParams(nextParams, { replace: true });
                    }}
                  >
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <StatusPill tone={bug.severity}>{t(`common:severity.${bug.severity}`)}</StatusPill>
                      <StatusPill tone={bug.status}>{t(`common:bugStatus.${bug.status}`)}</StatusPill>
                      <StatusPill tone="medium">{t(`common:platforms.${bug.platform}`)}</StatusPill>
                    </div>
                    <p className="font-semibold">{bug.title}</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{bug.actual_result}</p>
                  </button>
                ))
              ) : (
                <div className="qa-empty-state rounded-[1.35rem] px-4 py-8 text-sm text-muted-foreground">
                  {t('bugReport:list.bugsCopy')}
                </div>
              )}
            </div>
          </SectionCard>

          {selectedBug ? (
            <SectionCard title={selectedBug.title} description={t('bugReport:list.detailCopy')} eyebrow={t('common:bugStatus.' + selectedBug.status)}>
              <div className="space-y-5">
                <div className="flex flex-wrap gap-2">
                  <StatusPill tone={selectedBug.severity}>{t(`common:severity.${selectedBug.severity}`)}</StatusPill>
                  <StatusPill tone={selectedBug.status}>{t(`common:bugStatus.${selectedBug.status}`)}</StatusPill>
                  <StatusPill tone="medium">{t(`common:platforms.${selectedBug.platform}`)}</StatusPill>
                </div>

                <div className="qa-surface-soft rounded-[1.35rem] p-4">
                  <p className="qa-kicker text-muted-foreground">{t('bugReport:fields.steps')}</p>
                  <ol className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                    {selectedBug.steps_to_reproduce.map((step, index) => (
                      <li key={`${selectedBug.id}-${index}`}>
                        <span className="mr-2 font-semibold text-foreground">{index + 1}.</span>
                        {step}
                      </li>
                    ))}
                  </ol>

                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="qa-kicker text-muted-foreground">{t('bugReport:fields.expectedResult')}</p>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{selectedBug.expected_result}</p>
                    </div>
                    <div>
                      <p className="qa-kicker text-muted-foreground">{t('bugReport:fields.actualResult')}</p>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{selectedBug.actual_result}</p>
                    </div>
                  </div>
                </div>

                {currentTester?.is_admin ? (
                  <div className="flex flex-wrap gap-2">
                    {BUG_STATUSES.map((status) => (
                      <Button
                        key={status}
                        type="button"
                        variant="outline"
                        className="rounded-full border-white/10 bg-white/5"
                        disabled={isSaving}
                        onClick={() => handleStatusChange(status)}
                      >
                        {t(`common:bugStatus.${status}`)}
                      </Button>
                    ))}
                  </div>
                ) : null}

                <div className="qa-surface-soft rounded-[1.35rem] p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-sky-300" />
                    <p className="qa-heading text-lg font-bold">{t('bugReport:comments.title')}</p>
                  </div>

                  <div className="space-y-3">
                    {comments.map((comment) => {
                      const author = state.testers.find((tester) => tester.id === comment.author_id);

                      return (
                        <div key={comment.id} className="rounded-[1.1rem] border border-white/10 bg-black/20 p-3">
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <ProfileAvatar tester={author} className="h-10 w-10" />
                              <div>
                                <p className="font-semibold">{author?.display_name}</p>
                                <p className="text-xs text-muted-foreground">{formatDateTime(comment.created_at, language)}</p>
                              </div>
                            </div>
                            {comment.is_pinned ? <StatusPill tone="verified">{t('bugReport:comments.pinned')}</StatusPill> : null}
                          </div>
                          <div className="prose prose-invert max-w-none text-sm prose-p:my-2 prose-li:my-1">
                            <ReactMarkdown>{comment.body}</ReactMarkdown>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 space-y-3">
                    <Textarea
                      className="qa-textarea min-h-24 px-4 py-3"
                      value={commentBody}
                      onChange={(event) => setCommentBody(event.target.value)}
                      placeholder={t('bugReport:comments.placeholder')}
                    />
                    <Button
                      className="rounded-full"
                      disabled={isSaving || !commentBody.trim()}
                      onClick={handleAddComment}
                    >
                      {t('bugReport:comments.action')}
                    </Button>
                  </div>
                </div>
              </div>
            </SectionCard>
          ) : null}
        </div>
      </div>
    </PageShell>
  );
}
