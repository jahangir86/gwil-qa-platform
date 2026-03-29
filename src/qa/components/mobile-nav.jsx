import React from 'react';
import { Bug, ClipboardList, LayoutGrid, Trophy, UserRound } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { MOBILE_NAV_ITEMS } from '@/qa/lib/constants';

const iconMap = {
  LayoutGrid,
  ClipboardList,
  Bug,
  Trophy,
  UserRound,
};

export function MobileNav() {
  const { t } = useTranslation('common');

  return (
    <nav className="qa-panel fixed inset-x-4 bottom-4 z-50 flex rounded-[1.35rem] p-2 xl:hidden">
      {MOBILE_NAV_ITEMS.map((item) => {
        const Icon = iconMap[item.icon];

        return (
          <NavLink
            key={item.id}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center justify-center rounded-[1rem] px-3 py-2 text-[11px] font-semibold ${
                isActive ? 'bg-white text-slate-950' : 'text-muted-foreground'
              }`
            }
          >
            <Icon className="mb-1 h-4 w-4" />
            <span>{t(`nav.${item.id}`)}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
