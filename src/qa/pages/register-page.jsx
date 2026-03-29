import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { PageShell } from '@/qa/components/page-shell';
import { SectionCard } from '@/qa/components/section-card';
import {
  AVAILABILITY_OPTIONS,
  COUNTRIES,
  DEVICE_IDS,
  EXPERIENCE_LEVELS,
  NOTIFICATION_OPTIONS,
  TESTING_TYPE_IDS,
  TOOL_IDS,
} from '@/qa/lib/constants';
import { useQaApp } from '@/qa/hooks/use-qa-app';
import { formatLocaleLanguage, formatNumber, getBrowserDefaults } from '@/qa/lib/helpers';

const browserDefaults = getBrowserDefaults();

function createInitialForm(preferredLanguage) {
  return {
    fullName: '',
    email: '',
    displayName: '',
    password: '',
    confirmPassword: '',
    country: browserDefaults.country,
    preferredLanguage,
    experienceLevel: 'beginner',
    testingTypes: ['manual_functional'],
    devices: [],
    tools: [],
    profileLinks: {
      github: '',
      linkedin: '',
      portfolio: '',
    },
    availabilityHours: '3-5',
    timezone: browserDefaults.timezone,
    notificationPrefs: {
      email: 'weekly',
      push: 'realtime',
    },
  };
}

export function RegisterPage() {
  const { t } = useTranslation(['common', 'dashboard', 'landing']);
  const { registerTester, dashboardStats, state, language, isAuthenticated } = useQaApp();
  const navigate = useNavigate();
  const [step, setStep] = React.useState(0);
  const [form, setForm] = React.useState(() => createInitialForm(language || browserDefaults.preferredLanguage));
  const [error, setError] = React.useState('');
  const [info, setInfo] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const preferredLanguageTouchedRef = React.useRef(false);
  const activeCampaignCount = state.campaigns.filter((campaign) => campaign.status === 'active').length;

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate('/qa/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  React.useEffect(() => {
    if (preferredLanguageTouchedRef.current) {
      return;
    }

    setForm((previous) =>
      previous.preferredLanguage === language
        ? previous
        : {
            ...previous,
            preferredLanguage: language || browserDefaults.preferredLanguage,
          }
    );
  }, [language]);

  function updateField(field, value) {
    if (field === 'preferredLanguage') {
      preferredLanguageTouchedRef.current = true;
    }

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function toggleArrayField(field, value) {
    setForm((previous) => {
      const nextValues = previous[field].includes(value)
        ? previous[field].filter((item) => item !== value)
        : [...previous[field], value];

      return {
        ...previous,
        [field]: nextValues,
      };
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setInfo('');

    if (form.password !== form.confirmPassword) {
      setError(t('common:messages.passwordMismatch'));
      return;
    }

    setIsSubmitting(true);
    const result = await registerTester(form);
    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? t('common:messages.loginFailed'));
      return;
    }

    if (result.needsEmailConfirmation) {
      setInfo(t('common:messages.authNeedsConfirmation'));
      return;
    }
  }

  return (
    <PageShell publicMode title={t('dashboard:register.title')} description={t('dashboard:register.copy')}>
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <SectionCard
          title={t(`dashboard:register.steps.${step}.title`)}
          description={t(`dashboard:register.steps.${step}.copy`)}
          eyebrow={t('dashboard:register.eyebrow')}
        >
          <div className="space-y-6">
            <div className="space-y-3">
              <Progress value={(step + 1) * 33.34} className="h-2 bg-white/10" />
              <div className="grid gap-3 sm:grid-cols-3">
                {[0, 1, 2].map((stepIndex) => (
                  <button
                    key={stepIndex}
                    type="button"
                    className={`rounded-[1.1rem] border px-4 py-3 text-left transition ${
                      stepIndex === step
                        ? 'border-white/20 bg-white/10'
                        : 'border-white/10 bg-white/[0.03] text-muted-foreground'
                    }`}
                    onClick={() => setStep(stepIndex)}
                  >
                    <p className="qa-kicker text-muted-foreground">{`0${stepIndex + 1}`}</p>
                    <p className="mt-2 text-sm font-semibold">{t(`dashboard:register.steps.${stepIndex}.title`)}</p>
                  </button>
                ))}
              </div>
            </div>

            <form className="space-y-6" onSubmit={handleSubmit}>
              {step === 0 ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2 md:col-span-2">
                    <label className="qa-quiet-label">{t('common:labels.fullName')}</label>
                    <Input className="qa-field h-12" value={form.fullName} onChange={(event) => updateField('fullName', event.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.email')}</label>
                    <Input type="email" className="qa-field h-12" value={form.email} onChange={(event) => updateField('email', event.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.displayName')}</label>
                    <Input className="qa-field h-12" value={form.displayName} onChange={(event) => updateField('displayName', event.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.country')}</label>
                    <select className="qa-select h-12 px-4 text-sm" value={form.country} onChange={(event) => updateField('country', event.target.value)}>
                      {COUNTRIES.map((country) => (
                        <option key={country} value={country}>
                          {country}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.language')}</label>
                    <select className="qa-select h-12 px-4 text-sm" value={form.preferredLanguage} onChange={(event) => updateField('preferredLanguage', event.target.value)}>
                      <option value="en">{formatLocaleLanguage('en')}</option>
                      <option value="ru">{formatLocaleLanguage('ru')}</option>
                      <option value="hi">{formatLocaleLanguage('hi')}</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.password')}</label>
                    <Input type="password" className="qa-field h-12" value={form.password} onChange={(event) => updateField('password', event.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.confirmPassword')}</label>
                    <Input type="password" className="qa-field h-12" value={form.confirmPassword} onChange={(event) => updateField('confirmPassword', event.target.value)} required />
                  </div>
                </div>
              ) : null}

              {step === 1 ? (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.experienceLevel')}</label>
                    <div className="grid gap-2 md:grid-cols-2">
                      {EXPERIENCE_LEVELS.map((level) => (
                        <button
                          key={level}
                          type="button"
                          className={`rounded-[1rem] border p-4 text-left ${
                            form.experienceLevel === level
                              ? 'border-pink-400/35 bg-pink-500/10'
                              : 'border-white/10 bg-white/[0.03]'
                          }`}
                          onClick={() => updateField('experienceLevel', level)}
                        >
                          <p className="font-semibold">{t(`common:experience.${level}`)}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.testingTypes')}</label>
                    <div className="grid gap-3 md:grid-cols-2">
                      {TESTING_TYPE_IDS.map((typeId) => (
                        <label key={typeId} className="qa-surface-soft flex items-start gap-3 rounded-[1rem] p-4">
                          <Checkbox checked={form.testingTypes.includes(typeId)} onCheckedChange={() => toggleArrayField('testingTypes', typeId)} />
                          <span className="text-sm leading-6">{t(`common:testingTypes.${typeId}`)}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.devices')}</label>
                    <div className="grid gap-3 md:grid-cols-2">
                      {DEVICE_IDS.map((deviceId) => (
                        <label key={deviceId} className="qa-surface-soft flex items-start gap-3 rounded-[1rem] p-4">
                          <Checkbox checked={form.devices.includes(deviceId)} onCheckedChange={() => toggleArrayField('devices', deviceId)} />
                          <span className="text-sm leading-6">{t(`common:devices.${deviceId}`)}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.tools')}</label>
                    <div className="grid gap-3 md:grid-cols-2">
                      {TOOL_IDS.map((toolId) => (
                        <label key={toolId} className="qa-surface-soft flex items-start gap-3 rounded-[1rem] p-4">
                          <Checkbox checked={form.tools.includes(toolId)} onCheckedChange={() => toggleArrayField('tools', toolId)} />
                          <span className="text-sm leading-6">{t(`common:tools.${toolId}`)}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.profileLinks')}</label>
                    <Textarea
                      className="qa-textarea min-h-28 px-4 py-3"
                      placeholder={t('dashboard:register.linksPlaceholder')}
                      value={[form.profileLinks.github, form.profileLinks.linkedin, form.profileLinks.portfolio].filter(Boolean).join('\n')}
                      onChange={(event) =>
                        updateField('profileLinks', {
                          github: event.target.value.split('\n')[0] ?? '',
                          linkedin: event.target.value.split('\n')[1] ?? '',
                          portfolio: event.target.value.split('\n')[2] ?? '',
                        })
                      }
                    />
                  </div>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.hoursPerWeek')}</label>
                    <select className="qa-select h-12 px-4 text-sm" value={form.availabilityHours} onChange={(event) => updateField('availabilityHours', event.target.value)}>
                      {AVAILABILITY_OPTIONS.map((hours) => (
                        <option key={hours} value={hours}>
                          {t(`common:availability.${hours}`)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.timezone')}</label>
                    <Input className="qa-field h-12" value={form.timezone} onChange={(event) => updateField('timezone', event.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:notificationPrefs.weekly')}</label>
                    <select className="qa-select h-12 px-4 text-sm" value={form.notificationPrefs.email} onChange={(event) => updateField('notificationPrefs', { ...form.notificationPrefs, email: event.target.value })}>
                      {NOTIFICATION_OPTIONS.map((preference) => (
                        <option key={preference} value={preference}>
                          {t(`common:notificationPrefs.${preference}`)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="qa-quiet-label">{t('common:labels.emailDigest')}</label>
                    <select className="qa-select h-12 px-4 text-sm" value={form.notificationPrefs.push} onChange={(event) => updateField('notificationPrefs', { ...form.notificationPrefs, push: event.target.value })}>
                      <option value="realtime">{t('common:notificationPrefs.realtime')}</option>
                      <option value="weekly">{t('common:notificationPrefs.weekly')}</option>
                    </select>
                  </div>
                </div>
              ) : null}

              {error ? <p className="text-sm text-rose-300">{error}</p> : null}
              {info ? <p className="text-sm text-emerald-300">{info}</p> : null}

              <div className="flex flex-wrap justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full border-white/10 bg-white/5"
                  onClick={() => setStep((previous) => Math.max(0, previous - 1))}
                  disabled={step === 0}
                >
                  {t('common:actions.back')}
                </Button>

                {step < 2 ? (
                  <Button type="button" className="rounded-full px-5" onClick={() => setStep((previous) => Math.min(2, previous + 1))}>
                    {t('common:actions.next')}
                  </Button>
                ) : (
                  <Button type="submit" disabled={isSubmitting} className="rounded-full px-5">
                    {t('common:actions.finish')}
                  </Button>
                )}
              </div>
            </form>
          </div>
        </SectionCard>

        <div className="space-y-6">
          <div className="qa-panel rounded-[1.6rem] p-5">
            <p className="qa-kicker text-muted-foreground">{t('landing:hero.pillOne')}</p>
            <div className="mt-4 grid gap-3">
              <div className="qa-surface-soft rounded-[1.2rem] p-4">
                <p className="qa-kicker text-muted-foreground">{t('landing:stats.testers')}</p>
                <p className="qa-heading mt-2 text-2xl font-bold">{formatNumber(dashboardStats.totalTesters, language)}</p>
              </div>
              <div className="qa-surface-soft rounded-[1.2rem] p-4">
                <p className="qa-kicker text-muted-foreground">{t('landing:stats.bugs')}</p>
                <p className="qa-heading mt-2 text-2xl font-bold">{formatNumber(dashboardStats.totalBugs, language)}</p>
              </div>
              <div className="qa-surface-soft rounded-[1.2rem] p-4">
                <p className="qa-kicker text-muted-foreground">{t('common:nav.campaigns')}</p>
                <p className="qa-heading mt-2 text-2xl font-bold">{formatNumber(activeCampaignCount, language)}</p>
              </div>
            </div>
          </div>

          <SectionCard title={t('landing:how.title')} description={t('landing:how.copy')} eyebrow={t('landing:hero.pillTwo')}>
            <div className="space-y-3">
              {[0, 1, 2].map((stepIndex) => (
                <div key={stepIndex} className="qa-surface-soft rounded-[1.2rem] p-4">
                  <p className="qa-kicker text-muted-foreground">{`0${stepIndex + 1}`}</p>
                  <p className="mt-2 font-semibold">{t(`dashboard:register.steps.${stepIndex}.title`)}</p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{t(`dashboard:register.steps.${stepIndex}.copy`)}</p>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </PageShell>
  );
}
