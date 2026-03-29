import React from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { buildAvatarGradient, getInitials } from '@/qa/lib/helpers';

export function ProfileAvatar({ tester, className = 'h-12 w-12' }) {
  if (!tester) {
    return null;
  }

  return (
    <Avatar className={`${className} ring-2 ring-white/10`}>
      {tester.avatar_url ? <AvatarImage src={tester.avatar_url} alt={tester.display_name} /> : null}
      <AvatarFallback className={`bg-gradient-to-br ${buildAvatarGradient(tester.display_name)} text-sm font-bold text-white`}>
        {getInitials(tester.display_name || tester.full_name)}
      </AvatarFallback>
    </Avatar>
  );
}
