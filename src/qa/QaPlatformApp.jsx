import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import '@/qa/i18n';
import '@/qa/qa.css';

import { useQaApp } from '@/qa/hooks/use-qa-app';
import { QaAppProvider } from '@/qa/providers/qa-app-provider';
import { AdminPage } from '@/qa/pages/admin-page';
import { BugReportPage } from '@/qa/pages/bug-report-page';
import { BugsPage } from '@/qa/pages/bugs-page';
import { CampaignsPage } from '@/qa/pages/campaigns-page';
import { DashboardPage } from '@/qa/pages/dashboard-page';
import { LandingPage } from '@/qa/pages/landing-page';
import { LeaderboardPage } from '@/qa/pages/leaderboard-page';
import { LearningPage } from '@/qa/pages/learning-page';
import { LoginPage } from '@/qa/pages/login-page';
import { ProfilePage } from '@/qa/pages/profile-page';
import { RegisterPage } from '@/qa/pages/register-page';
import { TestRunPage } from '@/qa/pages/test-run-page';

function ProtectedRoute({ children }) {
  const { isAuthenticated, isInitializing, currentTester, dataError } = useQaApp();
  const { t } = useTranslation('common');

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] px-6 text-center text-sm text-white/70">
        {t('messages.loadingPlatform')}
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/qa/login" replace />;
  }

  if (!currentTester) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] px-6 text-center text-sm text-white/70">
        {dataError || t('messages.finishingProfile')}
      </div>
    );
  }

  return children;
}

function AdminRoute({ children }) {
  const { currentTester } = useQaApp();

  if (!currentTester?.is_admin) {
    return <Navigate to="/qa/dashboard" replace />;
  }

  return children;
}

function QaPlatformRoutes() {
  const { theme } = useQaApp();

  React.useEffect(() => {
    document.body.classList.add('qa-platform-active');
    document.body.dataset.qaTheme = theme;

    const manifestLink = document.querySelector('link[rel="manifest"]') || document.createElement('link');
    manifestLink.setAttribute('rel', 'manifest');
    manifestLink.setAttribute('href', '/manifest-qa.json');
    document.head.appendChild(manifestLink);

    let themeMeta = document.querySelector('meta[name="theme-color"]');
    if (!themeMeta) {
      themeMeta = document.createElement('meta');
      themeMeta.setAttribute('name', 'theme-color');
      document.head.appendChild(themeMeta);
    }
    themeMeta.setAttribute('content', theme === 'dark' ? '#0a0a0a' : '#ffffff');

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/qa-sw.js').catch(() => undefined);
    }

    return () => {
      document.body.classList.remove('qa-platform-active');
      delete document.body.dataset.qaTheme;
    };
  }, [theme]);

  return (
    <Routes>
      <Route index element={<LandingPage />} />
      <Route path="login" element={<LoginPage />} />
      <Route path="register" element={<RegisterPage />} />
      <Route
        path="dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="campaigns"
        element={
          <ProtectedRoute>
            <CampaignsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="campaigns/:campaignId/run"
        element={
          <ProtectedRoute>
            <TestRunPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="report"
        element={
          <ProtectedRoute>
            <BugReportPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="bugs"
        element={
          <ProtectedRoute>
            <BugsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="leaderboard"
        element={
          <ProtectedRoute>
            <LeaderboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="learning"
        element={
          <ProtectedRoute>
            <LearningPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="admin"
        element={
          <ProtectedRoute>
            <AdminRoute>
              <AdminPage />
            </AdminRoute>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/qa" replace />} />
    </Routes>
  );
}

export function QaPlatformApp() {
  return (
    <QaAppProvider>
      <QaPlatformRoutes />
    </QaAppProvider>
  );
}
