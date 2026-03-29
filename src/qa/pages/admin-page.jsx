import React from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';

import { PageShell } from '@/qa/components/page-shell';
import { SectionCard } from '@/qa/components/section-card';
import { StatusPill } from '@/qa/components/status-pill';
import { useQaApp } from '@/qa/hooks/use-qa-app';

export function AdminPage() {
  const { t } = useTranslation(['admin', 'common']);
  const { state, language } = useQaApp();

  const bugTrend = React.useMemo(() => {
    const formatter = new Intl.DateTimeFormat(language, { weekday: 'short' });
    const days = [];

    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - offset);

      days.push({
        key: date.toISOString().slice(0, 10),
        name: formatter.format(date),
        bugs: 0,
      });
    }

    const bugCountByDay = new Map(days.map((entry) => [entry.key, entry]));

    state.bugs.forEach((bug) => {
      if (!bug.created_at) {
        return;
      }

      const date = new Date(bug.created_at);
      date.setHours(0, 0, 0, 0);
      const key = date.toISOString().slice(0, 10);
      const bucket = bugCountByDay.get(key);

      if (bucket) {
        bucket.bugs += 1;
      }
    });

    return days;
  }, [language, state.bugs]);

  const bugBySeverity = [
    { name: t('common:severity.blocker'), total: state.bugs.filter((bug) => bug.severity === 'blocker').length },
    { name: t('common:severity.critical'), total: state.bugs.filter((bug) => bug.severity === 'critical').length },
    { name: t('common:severity.major'), total: state.bugs.filter((bug) => bug.severity === 'major').length },
    { name: t('common:severity.minor'), total: state.bugs.filter((bug) => bug.severity === 'minor').length },
  ];

  return (
    <PageShell title={t('admin:page.title')} description={t('admin:page.copy')}>
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Metric title={t('admin:metrics.totalTesters')} value={state.testers.length} />
          <Metric title={t('admin:metrics.activeThisWeek')} value={state.onlineTesterIds.length} />
          <Metric title={t('admin:metrics.totalBugs')} value={state.bugs.length} />
          <Metric title={t('admin:metrics.activeCampaigns')} value={state.campaigns.filter((campaign) => campaign.status === 'active').length} />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <SectionCard title={t('admin:charts.bugsOverTime')} description={t('admin:charts.bugsOverTimeCopy')}>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={bugTrend}>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip />
                  <Line type="monotone" dataKey="bugs" stroke="#ff4d8d" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>

          <SectionCard title={t('admin:charts.severityBreakdown')} description={t('admin:charts.severityBreakdownCopy')}>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bugBySeverity}>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip />
                  <Bar dataKey="total" fill="#3b82f6" radius={[12, 12, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
          <SectionCard title={t('admin:triage.title')} description={t('admin:triage.copy')}>
            <div className="space-y-3">
              {state.bugs.map((bug) => (
                <div key={bug.id} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4">
                  <div className="mb-2 flex flex-wrap gap-2">
                    <StatusPill tone={bug.severity}>{t(`common:severity.${bug.severity}`)}</StatusPill>
                    <StatusPill tone={bug.status}>{t(`common:bugStatus.${bug.status}`)}</StatusPill>
                  </div>
                  <p className="font-semibold">{bug.title}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{bug.actual_result}</p>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title={t('admin:testers.title')} description={t('admin:testers.copy')}>
            <div className="space-y-3">
              {state.testers.map((tester) => (
                <div key={tester.id} className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{tester.display_name}</p>
                      <p className="text-sm text-muted-foreground">{tester.country}</p>
                    </div>
                    <StatusPill tone="verified">{t(`common:levels.${tester.level}`)}</StatusPill>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </PageShell>
  );
}

function Metric({ title, value }) {
  return (
    <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
      <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{title}</p>
      <p className="qa-heading mt-3 text-4xl font-bold">{value}</p>
    </div>
  );
}
