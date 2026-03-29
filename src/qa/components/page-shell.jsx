import React from 'react';
import { Bell, BookOpen, Bug, ChevronDown, ClipboardList, LayoutGrid, LogOut, Shield, Trophy, UserRound } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ProfileAvatar } from '@/qa/components/profile-avatar';
import { LanguageSwitcher } from '@/qa/components/language-switcher';
import { MobileNav } from '@/qa/components/mobile-nav';
import { ThemeToggle } from '@/qa/components/theme-toggle';
import { useQaApp } from '@/qa/hooks/use-qa-app';

const APP_LINKS = [
  { id: 'dashboard', to: '/qa/dashboard', icon: LayoutGrid },
  { id: 'campaigns', to: '/qa/campaigns', icon: ClipboardList },
  { id: 'bugs', to: '/qa/bugs', icon: Bug },
  { id: 'leaderboard', to: '/qa/leaderboard', icon: Trophy },
  { id: 'learning', to: '/qa/learning', icon: BookOpen },
];

export function PageShell({ title, description, publicMode = false, children }) {
  const { t } = useTranslation('common');
  const location = useLocation();
  const { currentTester, isAuthenticated, logout, state, isConfigured, dataError } = useQaApp();
  const unreadNotifications = state.notifications.filter((notification) => !notification.is_read && notification.tester_id === currentTester?.id).length;

  return (
    <div className="qa-app">
      <div className="mx-auto flex min-h-screen w-full max-w-[1360px] flex-col px-4 pb-28 pt-4 sm:px-6 lg:px-8">
        <header className="qa-panel qa-shell-header mb-6 rounded-[1.75rem] px-4 py-4 sm:px-5">
          <div className={`${publicMode ? 'flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between' : 'qa-header-grid'}`}>
            <NavLink to="/qa" className="qa-brand-lockup qa-header-brand flex items-center gap-3">
              <img
                src="/icons/gwil-qa-icon.svg"
                alt={t('brand.name')}
                className="h-12 w-12 shrink-0 rounded-[1rem]"
              />
              <div className="min-w-0">
                <p className="qa-heading whitespace-nowrap text-xl font-bold tracking-tight">{t('brand.name')}</p>
                <p className="hidden whitespace-nowrap text-sm text-muted-foreground lg:block">{t('brand.tagline')}</p>
              </div>
            </NavLink>

            {!publicMode ? (
              <nav className="qa-nav-pill qa-header-nav hidden rounded-[1rem] p-1 xl:flex">
                {APP_LINKS.map((link) => {
                  const Icon = link.icon;

                  return (
                    <NavLink
                      key={link.id}
                      to={link.to}
                      className={({ isActive }) =>
                        `inline-flex shrink-0 items-center gap-2 rounded-[0.85rem] px-4 py-2 text-sm font-semibold whitespace-nowrap ${
                          isActive ? 'bg-white text-slate-950 shadow-sm' : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4" />
                      <span>{t(`nav.${link.id}`)}</span>
                    </NavLink>
                  );
                })}

                {currentTester?.is_admin ? (
                  <NavLink
                    to="/qa/admin"
                    className={({ isActive }) =>
                      `inline-flex shrink-0 items-center gap-2 rounded-[0.85rem] px-4 py-2 text-sm font-semibold whitespace-nowrap ${
                        isActive ? 'bg-white text-slate-950 shadow-sm' : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                      }`
                    }
                  >
                    <Shield className="h-4 w-4" />
                    <span>{t('nav.admin')}</span>
                  </NavLink>
                ) : null}
              </nav>
            ) : null}

            <div className={`${publicMode ? 'flex flex-wrap items-center gap-2 sm:gap-3' : 'qa-header-controls flex flex-wrap items-center gap-2 sm:gap-3 xl:flex-nowrap'}`}>
              <LanguageSwitcher compact={!publicMode} />
              <ThemeToggle />

              {isAuthenticated && currentTester ? (
                <>
                  <NavLink
                    to="/qa/profile?tab=notifications"
                    className={({ isActive }) =>
                      `qa-nav-pill qa-header-control flex items-center gap-2 rounded-full px-3 py-2 text-sm ${
                        isActive ? 'border-white/20 bg-white/10 text-foreground' : 'text-muted-foreground'
                      }`
                    }
                  >
                    <Bell className="h-4 w-4 text-foreground" />
                    <span>{unreadNotifications}</span>
                  </NavLink>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="qa-nav-pill qa-header-control qa-header-profile flex min-w-0 items-center gap-3 rounded-full px-3 py-2 text-left"
                        aria-label={t('nav.profile')}
                      >
                        <ProfileAvatar tester={currentTester} className="h-10 w-10" />
                        <div className="hidden min-w-0 text-left sm:block">
                          <p className="truncate text-sm font-semibold">{currentTester.display_name}</p>
                          <p className="text-xs text-muted-foreground">{t(`levels.${currentTester.level}`)}</p>
                        </div>
                        <ChevronDown className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="qa-header-menu w-56 rounded-2xl border-white/10 bg-[rgba(12,14,20,0.96)] p-2 text-white backdrop-blur-xl"
                    >
                      <DropdownMenuLabel className="px-3 py-2">
                        <p className="truncate text-sm font-semibold">{currentTester.display_name}</p>
                        <p className="text-xs text-muted-foreground">{t(`levels.${currentTester.level}`)}</p>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator className="bg-white/10" />
                      <DropdownMenuItem asChild className="rounded-xl px-3 py-2.5 focus:bg-white/10 focus:text-white">
                        <NavLink to="/qa/profile">
                          <UserRound className="h-4 w-4" />
                          <span>{t('nav.profile')}</span>
                        </NavLink>
                      </DropdownMenuItem>
                      {currentTester.is_admin ? (
                        <DropdownMenuItem asChild className="rounded-xl px-3 py-2.5 focus:bg-white/10 focus:text-white">
                          <NavLink to="/qa/admin">
                            <Shield className="h-4 w-4" />
                            <span>{t('nav.admin')}</span>
                          </NavLink>
                        </DropdownMenuItem>
                      ) : null}
                      <DropdownMenuSeparator className="bg-white/10" />
                      <DropdownMenuItem
                        className="rounded-xl px-3 py-2.5 focus:bg-white/10 focus:text-white"
                        onSelect={(event) => {
                          event.preventDefault();
                          logout();
                        }}
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{t('actions.logout')}</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <NavLink to="/qa/login">
                    <Button variant="outline" className="rounded-full border-white/10 bg-white/5">
                      {t('actions.login')}
                    </Button>
                  </NavLink>
                  <NavLink to="/qa/register">
                    <Button className="rounded-full bg-primary text-primary-foreground">{t('actions.join')}</Button>
                  </NavLink>
                </div>
              )}
            </div>
          </div>
        </header>

        {!isConfigured ? (
          <div className="mb-6 rounded-[1.4rem] border border-amber-400/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
            {t('messages.supabaseMissing')}
          </div>
        ) : null}

        {dataError ? (
          <div className="mb-6 rounded-[1.4rem] border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
            {dataError}
          </div>
        ) : null}

        {(title || description) && (
          <div className="mb-6 rounded-[1.5rem] border border-white/10 bg-white/[0.02] px-5 py-5 sm:px-6">
            <p className="qa-kicker text-muted-foreground">{publicMode ? t('brand.tagline') : t('brand.name')}</p>
            {title ? <h1 className="qa-heading text-3xl font-bold sm:text-5xl">{title}</h1> : null}
            {description ? <p className="mt-3 max-w-3xl text-base leading-7 text-muted-foreground sm:text-[1.02rem]">{description}</p> : null}
          </div>
        )}

        <main className={`${publicMode ? '' : 'qa-safe-bottom'} flex-1`}>{children}</main>

        {!publicMode && isAuthenticated ? <MobileNav key={location.pathname} /> : null}
      </div>
    </div>
  );
}
