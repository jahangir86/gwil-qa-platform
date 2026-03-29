import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const tableData = {
    testers: [],
    campaigns: [],
    campaign_test_cases: [],
    campaign_assignments: [],
    test_results: [],
    bugs: [],
    comments: [],
    announcements: [],
    notifications: [],
    xp_events: [],
    automation_scripts: [],
  };

  let authCallback = null;

  function resolveRows(table, filters, single = false) {
    const rows = (tableData[table] ?? []).filter((row) =>
      filters.every(([column, value]) => row?.[column] === value)
    );

    return {
      data: single ? rows[0] ?? null : rows,
      error: null,
    };
  }

  function createBuilder(table) {
    const filters = [];
    let mutation = null;

    const builder = {
      select: vi.fn(() => builder),
      order: vi.fn(() => builder),
      eq: vi.fn((column, value) => {
        filters.push([column, value]);
        return builder;
      }),
      insert: vi.fn((payload) => {
        mutation = { type: 'insert', payload };
        return builder;
      }),
      update: vi.fn((payload) => {
        mutation = { type: 'update', payload };
        return builder;
      }),
      upsert: vi.fn((payload) => {
        mutation = { type: 'upsert', payload };
        return builder;
      }),
      delete: vi.fn(() => {
        mutation = { type: 'delete' };
        return builder;
      }),
      maybeSingle: vi.fn(() => Promise.resolve(resolveRows(table, filters, true))),
      single: vi.fn(() => Promise.resolve(resolveRows(table, filters, true))),
      then: (resolve, reject) => {
        if (mutation?.type === 'update') {
          return Promise.resolve({ data: null, error: null }).then(resolve, reject);
        }

        if (mutation?.type === 'insert') {
          return Promise.resolve({ data: null, error: null }).then(resolve, reject);
        }

        if (mutation?.type === 'upsert') {
          return Promise.resolve({ data: null, error: null }).then(resolve, reject);
        }

        if (mutation?.type === 'delete') {
          return Promise.resolve({ data: null, error: null }).then(resolve, reject);
        }

        return Promise.resolve(resolveRows(table, filters, false)).then(resolve, reject);
      },
    };

    return builder;
  }

  const getSession = vi.fn();
  const signInWithPassword = vi.fn();
  const signUp = vi.fn();
  const signOut = vi.fn();
  const unsubscribe = vi.fn();
  const channelOn = vi.fn(function channelOnMock() {
    return this;
  });
  const channelSubscribe = vi.fn(() => ({}));
  const channel = vi.fn(() => ({
    on: channelOn,
    subscribe: channelSubscribe,
  }));
  const removeChannel = vi.fn();
  const invoke = vi.fn().mockResolvedValue({ data: null, error: null });

  const supabase = {
    auth: {
      getSession,
      signInWithPassword,
      signUp,
      signOut,
      onAuthStateChange: vi.fn((callback) => {
        authCallback = callback;
        return {
          data: {
            subscription: {
              unsubscribe,
            },
          },
        };
      }),
    },
    from: vi.fn((table) => createBuilder(table)),
    channel,
    removeChannel,
    functions: {
      invoke,
    },
    storage: {
      from: vi.fn(() => ({
        upload: vi.fn(),
        getPublicUrl: vi.fn(() => ({ data: { publicUrl: 'https://example.com/file' } })),
      })),
    },
  };

  return {
    tableData,
    supabase,
    getSession,
    signInWithPassword,
    signUp,
    signOut,
    authCallback: () => authCallback,
    channel,
    channelOn,
    channelSubscribe,
    removeChannel,
    invoke,
    unsubscribe,
  };
});

vi.mock('@/qa/lib/supabase-client', () => ({
  isSupabaseConfigured: true,
  supabase: mocks.supabase,
}));

vi.mock('@/qa/lib/offline-drafts', () => ({
  clearBugDraft: vi.fn().mockResolvedValue(undefined),
  listQueuedBugReports: vi.fn().mockResolvedValue([]),
  removeQueuedBugReport: vi.fn().mockResolvedValue(undefined),
}));

function createSession(userId = 'tester-1') {
  return {
    access_token: `token-${userId}`,
    refresh_token: `refresh-${userId}`,
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: userId,
      email: `${userId}@example.com`,
      email_confirmed_at: '2026-03-30T00:00:00.000Z',
      user_metadata: {
        full_name: 'QA Tester',
        display_name: 'qatester',
        preferred_language: 'en',
      },
    },
  };
}

async function renderQaHook() {
  const { QaAppProvider, useQaAppContext } = await import('@/qa/providers/qa-app-provider.jsx');
  const wrapper = ({ children }) => <QaAppProvider>{children}</QaAppProvider>;
  return renderHook(() => useQaAppContext(), { wrapper });
}

describe('QaAppProvider auth flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    const storage = new Map();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: vi.fn((key) => storage.get(key) ?? null),
        setItem: vi.fn((key, value) => {
          storage.set(key, String(value));
        }),
        removeItem: vi.fn((key) => {
          storage.delete(key);
        }),
      },
    });

    Object.keys(mocks.tableData).forEach((key) => {
      mocks.tableData[key] = [];
    });

    mocks.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    mocks.signInWithPassword.mockResolvedValue({ data: { session: null }, error: null });
    mocks.signUp.mockResolvedValue({ data: { session: null }, error: null });
    mocks.signOut.mockResolvedValue({ error: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not stay stuck in loading when session restore hangs', async () => {
    vi.useFakeTimers();
    mocks.getSession.mockImplementation(() => new Promise(() => {}));

    const hook = await renderQaHook();

    expect(hook.result.current.isInitializing).toBe(true);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(8_100);
      await Promise.resolve();
    });

    expect(hook.result.current.isInitializing).toBe(false);
    expect(hook.result.current.isAuthenticated).toBe(false);
    expect(hook.result.current.authError).toContain('could not restore your session');
  });

  it('hydrates the signed-in tester after session bootstrap', async () => {
    const session = createSession('tester-42');
    mocks.tableData.testers = [
      {
        id: 'tester-42',
        email: 'tester-42@example.com',
        full_name: 'QA Tester',
        display_name: 'qatester',
        country: 'Uzbekistan',
        preferred_language: 'en',
        experience_level: 'beginner',
        testing_types: ['manual_functional'],
        devices: [],
        tools: [],
        availability_hours: '1-2',
        timezone: 'Asia/Tashkent',
        notification_prefs: {},
        xp: 0,
        level: 'newbie',
        badges: [],
        is_admin: false,
        is_verified: true,
        is_banned: false,
        avatar_url: null,
        profile_links: null,
        created_at: '2026-03-30T00:00:00.000Z',
        last_active_at: '2026-03-30T00:00:00.000Z',
        streak_days: 0,
        streak_last_date: null,
      },
    ];
    mocks.getSession.mockResolvedValue({
      data: { session },
      error: null,
    });

    const hook = await renderQaHook();

    await waitFor(() => {
      expect(hook.result.current.isInitializing).toBe(false);
      expect(hook.result.current.currentTester?.id).toBe('tester-42');
    });

    expect(hook.result.current.isAuthenticated).toBe(true);
  });

  it('registers a synchronous auth listener callback', async () => {
    await renderQaHook();

    const callback = mocks.authCallback();
    const returnValue = callback?.('SIGNED_IN', createSession('tester-99'));

    expect(returnValue).toBeUndefined();
  });

  it('keeps a manual language switch instead of snapping back on refresh', async () => {
    const session = createSession('tester-lang');
    mocks.tableData.testers = [
      {
        id: 'tester-lang',
        email: 'tester-lang@example.com',
        full_name: 'QA Tester',
        display_name: 'qatester',
        country: 'Uzbekistan',
        preferred_language: 'en',
        experience_level: 'beginner',
        testing_types: ['manual_functional'],
        devices: [],
        tools: [],
        availability_hours: '1-2',
        timezone: 'Asia/Tashkent',
        notification_prefs: {},
        xp: 0,
        level: 'newbie',
        badges: [],
        is_admin: false,
        is_verified: true,
        is_banned: false,
        avatar_url: null,
        profile_links: null,
        created_at: '2026-03-30T00:00:00.000Z',
        last_active_at: '2026-03-30T00:00:00.000Z',
        streak_days: 0,
        streak_last_date: null,
      },
    ];
    mocks.getSession.mockResolvedValue({
      data: { session },
      error: null,
    });

    const hook = await renderQaHook();

    await waitFor(() => {
      expect(hook.result.current.language).toBe('en');
    });

    await act(async () => {
      hook.result.current.setLanguage('ru');
    });

    expect(hook.result.current.language).toBe('ru');

    await act(async () => {
      await hook.result.current.refreshData();
    });

    expect(hook.result.current.language).toBe('ru');
  });

  it('keeps a stored manual language choice during bootstrap hydration', async () => {
    const session = createSession('tester-manual-language');
    mocks.tableData.testers = [
      {
        id: 'tester-manual-language',
        email: 'tester-manual-language@example.com',
        full_name: 'QA Tester',
        display_name: 'qatester',
        country: 'Uzbekistan',
        preferred_language: 'hi',
        experience_level: 'beginner',
        testing_types: ['manual_functional'],
        devices: [],
        tools: [],
        availability_hours: '1-2',
        timezone: 'Asia/Tashkent',
        notification_prefs: {},
        xp: 0,
        level: 'newbie',
        badges: [],
        is_admin: false,
        is_verified: true,
        is_banned: false,
        avatar_url: null,
        profile_links: null,
        created_at: '2026-03-30T00:00:00.000Z',
        last_active_at: '2026-03-30T00:00:00.000Z',
        streak_days: 0,
        streak_last_date: null,
      },
    ];
    mocks.getSession.mockResolvedValue({
      data: { session },
      error: null,
    });

    globalThis.localStorage.setItem('gwil-qa-language', 'ru');
    globalThis.localStorage.setItem('gwil-qa-language-source', 'manual');

    const hook = await renderQaHook();

    await waitFor(() => {
      expect(hook.result.current.currentTester?.id).toBe('tester-manual-language');
    });

    expect(hook.result.current.language).toBe('ru');
  });
});
