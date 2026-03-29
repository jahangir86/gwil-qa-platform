import React from 'react';
import { Bug, ClipboardList } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageShell } from '@/qa/components/page-shell';
import { SectionCard } from '@/qa/components/section-card';
import { StatusPill } from '@/qa/components/status-pill';
import { useQaApp } from '@/qa/hooks/use-qa-app';
import { formatNumber, getLocalizedText } from '@/qa/lib/helpers';

export function LoginPage() {
  const { t } = useTranslation(['common', 'landing']);
  const { login, authError, isConfigured, dashboardStats, state, language, isAuthenticated } = useQaApp();
  const navigate = useNavigate();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const activeCampaigns = state.campaigns.filter((campaign) => campaign.status === 'active').slice(0, 2);
  const recentBugs = state.bugs.slice(0, 2);

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate('/qa/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextEmail = String(formData.get('email') ?? email).trim();
    const nextPassword = String(formData.get('password') ?? password);

    setEmail(nextEmail);
    setPassword(nextPassword);
    setIsSubmitting(true);
    setError('');
    const result = await login(nextEmail, nextPassword);
    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? authError ?? t('common:messages.loginFailed'));
      return;
    }
  }

  return (
    <PageShell publicMode title={t('landing:login.title')} description={t('landing:login.copy')}>
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[420px_minmax(0,1fr)]">
        <SectionCard
          title={t('landing:login.formTitle')}
          description={t('landing:login.formCopy')}
          eyebrow={t('landing:login.eyebrow')}
        >
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label className="qa-quiet-label">{t('common:labels.email')}</label>
              <Input
                type="email"
                name="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                className="qa-field h-12"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="qa-quiet-label">{t('common:labels.password')}</label>
              <Input
                type="password"
                name="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                className="qa-field h-12"
                required
              />
            </div>

            {error ? <p className="text-sm text-rose-300">{error}</p> : null}

            <Button type="submit" disabled={!isConfigured || isSubmitting} className="h-12 w-full rounded-[1rem] text-base">
              {isSubmitting ? t('common:actions.saving') : t('common:actions.login')}
            </Button>
          </form>

          <div className="qa-divider my-5" />

          <p className="text-sm text-muted-foreground">
            {t('landing:login.noAccount')}{' '}
            <Link to="/qa/register" className="font-semibold text-foreground underline underline-offset-4">
              {t('common:actions.join')}
            </Link>
          </p>
        </SectionCard>

        <div className="grid gap-6">
          <div className="qa-panel rounded-[1.75rem] p-6">
            <p className="qa-kicker text-muted-foreground">{t('landing:login.noteEyebrow')}</p>
            <h2 className="qa-heading mt-3 max-w-2xl text-[2.2rem] font-bold leading-tight">{t('landing:login.noteTitle')}</h2>
            <p className="mt-3 max-w-2xl text-base leading-8 text-muted-foreground">{t('landing:login.noteCopy')}</p>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="qa-surface-soft rounded-[1.25rem] p-4">
                <p className="qa-kicker text-muted-foreground">{t('landing:stats.testers')}</p>
                <p className="qa-heading mt-2 text-2xl font-bold">{formatNumber(dashboardStats.totalTesters, language)}</p>
              </div>
              <div className="qa-surface-soft rounded-[1.25rem] p-4">
                <p className="qa-kicker text-muted-foreground">{t('landing:stats.bugs')}</p>
                <p className="qa-heading mt-2 text-2xl font-bold">{formatNumber(dashboardStats.totalBugs, language)}</p>
              </div>
              <div className="qa-surface-soft rounded-[1.25rem] p-4">
                <p className="qa-kicker text-muted-foreground">{t('landing:hero.pillOne')}</p>
                <p className="qa-heading mt-2 text-2xl font-bold">{formatNumber(activeCampaigns.length, language)}</p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            <SectionCard title={t('common:nav.campaigns')} description={t('landing:login.pointOneCopy')} eyebrow={t('landing:hero.pillOne')}>
              <div className="space-y-3">
                {activeCampaigns.length ? (
                  activeCampaigns.map((campaign) => (
                    <div key={campaign.id} className="qa-surface-soft rounded-[1.25rem] p-4">
                      <div className="mb-2 flex items-center gap-2">
                        <ClipboardList className="h-4 w-4 text-pink-300" />
                        <StatusPill tone={campaign.priority}>{t(`common:priority.${campaign.priority}`)}</StatusPill>
                      </div>
                      <p className="font-semibold">{getLocalizedText(campaign.title, language)}</p>
                    </div>
                  ))
                ) : (
                  <div className="qa-empty-state rounded-[1.25rem] px-4 py-8 text-sm text-muted-foreground">
                    {t('landing:login.pointOneCopy')}
                  </div>
                )}
              </div>
            </SectionCard>

            <SectionCard title={t('common:nav.bugs')} description={t('landing:login.pointTwoCopy')} eyebrow={t('landing:hero.pillTwo')}>
              <div className="space-y-3">
                {recentBugs.length ? (
                  recentBugs.map((bug) => (
                    <div key={bug.id} className="qa-surface-soft rounded-[1.25rem] p-4">
                      <div className="mb-2 flex items-center gap-2">
                        <Bug className="h-4 w-4 text-orange-300" />
                        <StatusPill tone={bug.severity}>{t(`common:severity.${bug.severity}`)}</StatusPill>
                      </div>
                      <p className="font-semibold">{bug.title}</p>
                    </div>
                  ))
                ) : (
                  <div className="qa-empty-state rounded-[1.25rem] px-4 py-8 text-sm text-muted-foreground">
                    {t('landing:login.pointTwoCopy')}
                  </div>
                )}
              </div>
            </SectionCard>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
