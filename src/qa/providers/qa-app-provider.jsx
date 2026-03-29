import Fuse from 'fuse.js';
import React from 'react';

import {
  BUG_ATTACHMENTS_BUCKET,
  QA_LANGUAGE_KEY,
  QA_LANGUAGE_SOURCE_KEY,
  QA_THEME_KEY,
  QA_TUTORIAL_KEY,
  SUPPORTED_LANGUAGES,
} from '@/qa/lib/constants';
import {
  clearBugDraft,
  listQueuedBugReports,
  removeQueuedBugReport,
} from '@/qa/lib/offline-drafts';
import i18n from '@/qa/i18n';
import {
  getBrowserDefaults,
  getLevelFromXp,
  getXpProgress,
} from '@/qa/lib/helpers';
import { isSupabaseConfigured, supabase } from '@/qa/lib/supabase-client';

const QaAppContext = React.createContext(null);
const AUTH_BOOT_TIMEOUT_MS = 8_000;
const DATA_LOAD_TIMEOUT_MS = 12_000;

function normalizeSupportedLanguage(value) {
  return SUPPORTED_LANGUAGES.includes(value) ? value : 'en';
}

const EMPTY_STATE = {
  testers: [],
  campaigns: [],
  assignments: [],
  testResults: [],
  bugs: [],
  comments: [],
  announcements: [],
  notifications: [],
  xpEvents: [],
  activity: [],
  automationScripts: [],
  onlineTesterIds: [],
};

const browserDefaults = getBrowserDefaults();

function withTimeout(promise, timeoutMs, timeoutMessage) {
  let timeoutId;

  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = globalThis.setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, timeoutMs);
  });

  return Promise.race([
    promise.finally(() => globalThis.clearTimeout(timeoutId)),
    timeoutPromise,
  ]);
}

function toStringArray(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }

  if (typeof value === 'string' && value.trim()) {
    return [value];
  }

  return [];
}

function toJsonArray(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  return [];
}

function normalizeTester(row) {
  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    display_name: row.display_name,
    country: row.country,
    preferred_language: row.preferred_language ?? 'en',
    experience_level: row.experience_level ?? 'beginner',
    testing_types: toStringArray(row.testing_types),
    devices: toJsonArray(row.devices),
    tools: toStringArray(row.tools),
    availability_hours: row.availability_hours,
    timezone: row.timezone ?? browserDefaults.timezone,
    notification_prefs: row.notification_prefs ?? {},
    xp: row.xp ?? 0,
    level: row.level ?? getLevelFromXp(row.xp ?? 0).id,
    badges: toStringArray(row.badges),
    is_admin: Boolean(row.is_admin),
    is_verified: Boolean(row.is_verified),
    is_banned: Boolean(row.is_banned),
    avatar_url: row.avatar_url,
    profile_links: row.profile_links ?? null,
    created_at: row.created_at,
    last_active_at: row.last_active_at,
    streak_days: row.streak_days ?? 0,
    streak_last_date: row.streak_last_date,
  };
}

function normalizeTestCase(row) {
  return {
    id: row.id,
    campaign_id: row.campaign_id,
    title: {
      en: row.title_en,
      ru: row.title_ru,
      hi: row.title_hi,
    },
    steps: (Array.isArray(row.steps) ? row.steps : []).map((step, index) => ({
      step_number: step.step_number ?? index + 1,
      instruction: {
        en: step.instruction_en ?? step.instruction?.en ?? '',
        ru: step.instruction_ru ?? step.instruction?.ru ?? '',
        hi: step.instruction_hi ?? step.instruction?.hi ?? '',
      },
      expected_result: {
        en: step.expected_result_en ?? step.expected_result?.en ?? '',
        ru: step.expected_result_ru ?? step.expected_result?.ru ?? '',
        hi: step.expected_result_hi ?? step.expected_result?.hi ?? '',
      },
    })),
    order_index: row.order_index ?? 0,
  };
}

function normalizeCampaign(row, testCases, assignments) {
  const cases = testCases
    .filter((testCase) => testCase.campaign_id === row.id)
    .sort((left, right) => left.order_index - right.order_index);

  return {
    id: row.id,
    title: {
      en: row.title_en,
      ru: row.title_ru,
      hi: row.title_hi,
    },
    description: {
      en: row.description_en,
      ru: row.description_ru,
      hi: row.description_hi,
    },
    platforms: toStringArray(row.platforms),
    app_version: row.app_version,
    testing_types: toStringArray(row.testing_types),
    priority: row.priority,
    status: row.status,
    deadline: row.deadline,
    max_testers: row.max_testers,
    created_by: row.created_by,
    created_at: row.created_at,
    testers_joined: assignments.filter((assignment) => assignment.campaign_id === row.id).length,
    estimate_minutes: Math.max(12, cases.length * 10),
    languages: ['en', 'ru', 'hi'],
    test_cases: cases,
  };
}

function normalizeAssignment(row) {
  return {
    id: row.id,
    campaign_id: row.campaign_id,
    tester_id: row.tester_id,
    status: row.status,
    assigned_at: row.assigned_at,
    submitted_at: row.submitted_at,
    notes: row.notes ?? '',
  };
}

function normalizeTestResult(row) {
  return {
    id: row.id,
    test_case_id: row.test_case_id,
    tester_id: row.tester_id,
    campaign_id: row.campaign_id,
    status: row.status,
    actual_result: row.actual_result,
    attachments: toStringArray(row.attachments),
    device_info: row.device_info ?? {},
    submitted_at: row.submitted_at,
  };
}

function normalizeBug(row) {
  return {
    id: row.id,
    title: row.title,
    severity: row.severity,
    platform: row.platform,
    category: row.category,
    steps_to_reproduce: Array.isArray(row.steps_to_reproduce) ? row.steps_to_reproduce : [],
    expected_result: row.expected_result,
    actual_result: row.actual_result,
    reproducibility: row.reproducibility,
    device_info: row.device_info ?? {},
    app_version: row.app_version ?? 'unknown',
    environment: row.environment ?? {},
    attachments: toStringArray(row.attachments),
    tags: toStringArray(row.tags),
    status: row.status,
    reporter_id: row.reporter_id,
    assigned_to: row.assigned_to,
    duplicate_of: row.duplicate_of,
    upvote_count: row.upvote_count ?? 0,
    campaign_id: row.campaign_id,
    test_case_id: row.test_case_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function normalizeComment(row) {
  return {
    id: row.id,
    parent_type: row.parent_type,
    parent_id: row.parent_id,
    author_id: row.author_id,
    body: row.body,
    attachments: toStringArray(row.attachments),
    is_pinned: Boolean(row.is_pinned),
    created_at: row.created_at,
  };
}

function normalizeAnnouncement(row) {
  return {
    id: row.id,
    title: {
      en: row.title_en,
      ru: row.title_ru,
      hi: row.title_hi,
    },
    body: {
      en: row.body_en,
      ru: row.body_ru,
      hi: row.body_hi,
    },
    type: row.type,
    is_pinned: Boolean(row.is_pinned),
    created_by: row.created_by,
    created_at: row.created_at,
  };
}

function normalizeNotification(row) {
  return {
    id: row.id,
    tester_id: row.tester_id,
    type: row.type,
    title: row.title,
    body: row.body,
    reference_type: row.reference_type,
    reference_id: row.reference_id,
    is_read: Boolean(row.is_read),
    created_at: row.created_at,
  };
}

function normalizeAutomationScript(row) {
  return {
    id: row.id,
    tester_id: row.tester_id,
    campaign_id: row.campaign_id,
    title: row.title,
    language: row.language,
    code: row.code,
    version: row.version ?? 1,
    run_results: row.run_results ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function deriveActivityFeed({ bugs, assignments, campaigns, testers }) {
  const bugEvents = bugs.map((bug) => {
    const reporter = testers.find((tester) => tester.id === bug.reporter_id);
    return {
      id: `bug-${bug.id}`,
      type: 'bug_reported',
      actor_id: bug.reporter_id,
      actor_name:
        reporter?.display_name ??
        reporter?.full_name ??
        i18n.t('common:labels.testerFallback', { defaultValue: 'Tester' }),
      bug_id: bug.id,
      campaign_id: bug.campaign_id,
      created_at: bug.created_at,
    };
  });

  const submittedAssignments = assignments
    .filter((assignment) => assignment.status === 'submitted' || assignment.status === 'accepted')
    .map((assignment) => {
      const tester = testers.find((item) => item.id === assignment.tester_id);
      return {
        id: `assignment-${assignment.id}`,
        type: 'task_submitted',
        actor_id: assignment.tester_id,
        actor_name:
          tester?.display_name ??
          tester?.full_name ??
          i18n.t('common:labels.testerFallback', { defaultValue: 'Tester' }),
        assignment_id: assignment.id,
        campaign_id: assignment.campaign_id,
        created_at: assignment.submitted_at ?? assignment.assigned_at,
      };
    });

  const campaignEvents = campaigns
    .filter((campaign) => campaign.status === 'active')
    .map((campaign) => {
      const creator = testers.find((tester) => tester.id === campaign.created_by);
      return {
        id: `campaign-${campaign.id}`,
        type: 'campaign_launched',
        actor_id: campaign.created_by,
        actor_name:
          creator?.display_name ??
          creator?.full_name ??
          i18n.t('common:labels.adminFallback', { defaultValue: 'Admin' }),
        campaign_id: campaign.id,
        created_at: campaign.created_at,
      };
    });

  const fixedBugEvents = bugs
    .filter((bug) => bug.status === 'fixed' || bug.status === 'verified')
    .map((bug) => {
      const assignee = testers.find((tester) => tester.id === bug.assigned_to);
      return {
        id: `fixed-${bug.id}`,
        type: 'bug_fixed',
        actor_id: bug.assigned_to,
        actor_name:
          assignee?.display_name ??
          assignee?.full_name ??
          i18n.t('common:labels.adminFallback', { defaultValue: 'Admin' }),
        bug_id: bug.id,
        created_at: bug.updated_at,
      };
    });

  return [...bugEvents, ...submittedAssignments, ...campaignEvents, ...fixedBugEvents]
    .filter((item) => item.created_at)
    .sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime())
    .slice(0, 24);
}

function buildStateFromRows(rows) {
  const testers = (rows.testers ?? []).map(normalizeTester).sort((left, right) => right.xp - left.xp);
  const assignments = (rows.assignments ?? []).map(normalizeAssignment);
  const testCases = (rows.testCases ?? []).map(normalizeTestCase);
  const campaigns = (rows.campaigns ?? [])
    .map((row) => normalizeCampaign(row, testCases, assignments))
    .sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime());
  const testResults = (rows.testResults ?? []).map(normalizeTestResult);
  const bugs = (rows.bugs ?? []).map(normalizeBug).sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime());
  const comments = (rows.comments ?? []).map(normalizeComment).sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime());
  const announcements = (rows.announcements ?? []).map(normalizeAnnouncement).sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime());
  const notifications = (rows.notifications ?? []).map(normalizeNotification).sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime());
  const xpEvents = rows.xpEvents ?? [];
  const automationScripts = (rows.automationScripts ?? []).map(normalizeAutomationScript).sort((left, right) => new Date(right.updated_at).getTime() - new Date(left.updated_at).getTime());
  const onlineTesterIds = testers
    .filter((tester) => tester.last_active_at && Date.now() - new Date(tester.last_active_at).getTime() < 20 * 60 * 1000)
    .map((tester) => tester.id);

  return {
    testers,
    campaigns,
    assignments,
    testResults,
    bugs,
    comments,
    announcements,
    notifications,
    xpEvents,
    automationScripts,
    onlineTesterIds,
    activity: deriveActivityFeed({ bugs, assignments, campaigns, testers }),
  };
}

function buildProfilePayload(userId, email, formValues, isVerified = false) {
  return {
    id: userId,
    email: email.trim().toLowerCase(),
    full_name: formValues.fullName.trim(),
    display_name: formValues.displayName.trim(),
    country: formValues.country,
    preferred_language: formValues.preferredLanguage,
    experience_level: formValues.experienceLevel,
    testing_types: formValues.testingTypes,
    devices: formValues.devices,
    tools: formValues.tools,
    availability_hours: formValues.availabilityHours,
    timezone: formValues.timezone,
    notification_prefs: formValues.notificationPrefs,
    profile_links: formValues.profileLinks,
    level: 'newbie',
    xp: 0,
    badges: [],
    is_verified: isVerified,
    streak_days: 0,
    streak_last_date: null,
    last_active_at: new Date().toISOString(),
  };
}

function getProfileSeedFromUser(user, language) {
  const metadata = user?.user_metadata ?? {};

  return {
    fullName:
      metadata.full_name ??
      metadata.display_name ??
      (user?.email?.split('@')[0] ??
        i18n.t('common:labels.testerFallback', { defaultValue: 'Tester' })),
    displayName:
      metadata.display_name ??
      metadata.full_name ??
      i18n.t('common:labels.testerFallback', { defaultValue: 'Tester' }),
    country: metadata.country ?? browserDefaults.country,
    preferredLanguage: metadata.preferred_language ?? language,
    experienceLevel: metadata.experience_level ?? 'beginner',
    testingTypes:
      Array.isArray(metadata.testing_types) && metadata.testing_types.length > 0
        ? metadata.testing_types
        : ['manual_functional'],
    devices: Array.isArray(metadata.devices) ? metadata.devices : [],
    tools: Array.isArray(metadata.tools) ? metadata.tools : [],
    availabilityHours: metadata.availability_hours ?? '1-2',
    timezone: metadata.timezone ?? browserDefaults.timezone,
    notificationPrefs: metadata.notification_prefs ?? { email: 'weekly', push: 'realtime' },
    profileLinks: metadata.profile_links ?? null,
  };
}

async function maybeInvokeFunction(name, body) {
  if (!supabase) {
    return null;
  }

  try {
    const { data, error } = await supabase.functions.invoke(name, { body });
    if (error) {
      throw error;
    }
    return data;
  } catch {
    return null;
  }
}

function sanitizeFileName(fileName) {
  return (fileName || 'attachment')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function resolveAttachmentFile(attachment) {
  if (attachment instanceof File) {
    return attachment;
  }

  if (attachment?.file instanceof File) {
    return attachment.file;
  }

  return null;
}

async function uploadBugAttachments(attachments, testerId) {
  if (!supabase || !attachments?.length) {
    return [];
  }

  const uploadedUrls = [];

  for (const attachment of attachments) {
    if (typeof attachment === 'string') {
      uploadedUrls.push(attachment);
      continue;
    }

    if (typeof attachment?.url === 'string') {
      uploadedUrls.push(attachment.url);
      continue;
    }

    const file = resolveAttachmentFile(attachment);
    if (!file) {
      continue;
    }

    const safeName = sanitizeFileName(file.name);
    const uploadPath = `${testerId}/${new Date().toISOString().replace(/[:.]/g, '-')}-${globalThis.crypto?.randomUUID?.() ?? Date.now()}-${safeName}`;
    const { error } = await supabase.storage.from(BUG_ATTACHMENTS_BUCKET).upload(uploadPath, file, {
      upsert: false,
      contentType: file.type || undefined,
    });

    if (error) {
      throw error;
    }

    const { data } = supabase.storage.from(BUG_ATTACHMENTS_BUCKET).getPublicUrl(uploadPath);
    uploadedUrls.push(data.publicUrl);
  }

  return uploadedUrls;
}

export function QaAppProvider({ children }) {
  const [state, setState] = React.useState(EMPTY_STATE);
  const [session, setSession] = React.useState(null);
  const [language, setLanguageState] = React.useState(() =>
    normalizeSupportedLanguage(
      localStorage.getItem(QA_LANGUAGE_KEY) ?? i18n.resolvedLanguage ?? i18n.language ?? browserDefaults.preferredLanguage
    )
  );
  const [theme, setThemeState] = React.useState(() => localStorage.getItem(QA_THEME_KEY) || 'dark');
  const [tutorialSeen, setTutorialSeen] = React.useState(() => localStorage.getItem(QA_TUTORIAL_KEY) === 'true');
  const [isInitializing, setIsInitializing] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [authError, setAuthError] = React.useState('');
  const [dataError, setDataError] = React.useState('');
  const refreshRequestIdRef = React.useRef(0);
  const pendingLanguageRef = React.useRef(null);
  const syncedProfileLanguageUserIdRef = React.useRef(null);
  const languageRef = React.useRef(language);
  const hasManualLanguagePreferenceRef = React.useRef(
    localStorage.getItem(QA_LANGUAGE_SOURCE_KEY) === 'manual'
  );

  React.useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const currentTester = React.useMemo(() => {
    if (!session?.user?.id) {
      return null;
    }

    return state.testers.find((tester) => tester.id === session.user.id) ?? null;
  }, [session?.user?.id, state.testers]);

  const dashboardStats = React.useMemo(() => {
    return {
      totalTesters: state.testers.length,
      totalBugs: state.bugs.length,
      totalSessions: state.testResults.length + state.assignments.filter((assignment) => assignment.status === 'submitted' || assignment.status === 'accepted').length,
    };
  }, [state.assignments, state.bugs.length, state.testResults.length, state.testers.length]);

  const leaderboard = React.useMemo(() => {
    return [...state.testers]
      .map((tester) => ({
        ...tester,
        bugCount: state.bugs.filter((bug) => bug.reporter_id === tester.id).length,
        testCount: state.testResults.filter((result) => result.tester_id === tester.id).length,
      }))
      .sort((left, right) => right.xp - left.xp);
  }, [state.bugs, state.testResults, state.testers]);

  const repairTesterProfile = React.useCallback(async (user, overrideValues = null) => {
    if (!supabase || !user?.id) {
      return;
    }

    const { data: existingProfile, error: existingProfileError } = await withTimeout(
      supabase.from('testers').select('id').eq('id', user.id).maybeSingle(),
      DATA_LOAD_TIMEOUT_MS,
      i18n.t('common:messages.dataLoadTimeout', {
        defaultValue: 'The QA hub took too long to load. Refresh and try again.',
      })
    );

    if (existingProfileError) {
      throw existingProfileError;
    }

    if (existingProfile?.id) {
      const { error } = await withTimeout(
        supabase
          .from('testers')
          .update({
            email: user.email ?? '',
            is_verified: Boolean(user.email_confirmed_at),
            last_active_at: new Date().toISOString(),
          })
          .eq('id', user.id),
        DATA_LOAD_TIMEOUT_MS,
        i18n.t('common:messages.dataLoadTimeout', {
          defaultValue: 'The QA hub took too long to load. Refresh and try again.',
        })
      );

      if (error) {
        throw error;
      }

      return;
    }

    const profilePayload = buildProfilePayload(
      user.id,
      user.email ?? '',
      overrideValues ?? getProfileSeedFromUser(user, languageRef.current),
      Boolean(user.email_confirmed_at)
    );

    const { error } = await withTimeout(
      supabase.from('testers').insert(profilePayload),
      DATA_LOAD_TIMEOUT_MS,
      i18n.t('common:messages.dataLoadTimeout', {
        defaultValue: 'The QA hub took too long to load. Refresh and try again.',
      })
    );
    if (error) {
      throw error;
    }
  }, []);

  const refreshData = React.useCallback(async (user = null, options = {}) => {
    const { allowRepair = true } = options;
    const requestId = ++refreshRequestIdRef.current;

    if (!isSupabaseConfigured || !supabase) {
      if (refreshRequestIdRef.current === requestId) {
        setState(EMPTY_STATE);
        setDataError('');
        setIsRefreshing(false);
      }
      return {
        ok: false,
        error: i18n.t('common:messages.supabaseNotConfigured', {
          defaultValue: 'Supabase is not configured.',
        }),
      };
    }

    if (refreshRequestIdRef.current === requestId) {
      setIsRefreshing(true);
      setDataError('');
    }

    try {
      const [
        testersResult,
        campaignsResult,
        testCasesResult,
        assignmentsResult,
        testResultsResult,
        bugsResult,
        commentsResult,
        announcementsResult,
        automationScriptsResult,
        notificationsResult,
        xpEventsResult,
      ] = await withTimeout(
        Promise.all([
          supabase.from('testers').select('*').order('xp', { ascending: false }),
          supabase.from('campaigns').select('*').order('created_at', { ascending: false }),
          supabase.from('campaign_test_cases').select('*').order('order_index', { ascending: true }),
          supabase.from('campaign_assignments').select('*').order('assigned_at', { ascending: false }),
          supabase.from('test_results').select('*').order('submitted_at', { ascending: false }),
          supabase.from('bugs').select('*').order('created_at', { ascending: false }),
          supabase.from('comments').select('*').order('created_at', { ascending: false }),
          supabase.from('announcements').select('*').order('created_at', { ascending: false }),
          supabase.from('automation_scripts').select('*').order('updated_at', { ascending: false }),
          user
            ? supabase.from('notifications').select('*').eq('tester_id', user.id).order('created_at', { ascending: false })
            : Promise.resolve({ data: [], error: null }),
          user
            ? supabase.from('xp_events').select('*').eq('tester_id', user.id).order('created_at', { ascending: false })
            : Promise.resolve({ data: [], error: null }),
        ]),
        DATA_LOAD_TIMEOUT_MS,
        i18n.t('common:messages.dataLoadTimeout', {
          defaultValue: 'The QA hub took too long to load. Refresh and try again.',
        })
      );

      const firstError = [
        testersResult.error,
        campaignsResult.error,
        testCasesResult.error,
        assignmentsResult.error,
        testResultsResult.error,
        bugsResult.error,
        commentsResult.error,
        announcementsResult.error,
        automationScriptsResult.error,
        notificationsResult.error,
        xpEventsResult.error,
      ].find(Boolean);

      if (firstError) {
        throw firstError;
      }

      const nextState = buildStateFromRows({
        testers: testersResult.data,
        campaigns: campaignsResult.data,
        testCases: testCasesResult.data,
        assignments: assignmentsResult.data,
        testResults: testResultsResult.data,
        bugs: bugsResult.data,
        comments: commentsResult.data,
        announcements: announcementsResult.data,
        notifications: notificationsResult.data,
        xpEvents: xpEventsResult.data,
        automationScripts: automationScriptsResult.data,
      });

      const testerProfile = user ? nextState.testers.find((tester) => tester.id === user.id) : null;
      if (user && !testerProfile && allowRepair) {
        await repairTesterProfile(user);
        return await refreshData(user, { allowRepair: false });
      }

      if (user?.id && pendingLanguageRef.current) {
        nextState.testers = nextState.testers.map((tester) =>
          tester.id === user.id
            ? {
                ...tester,
                preferred_language: pendingLanguageRef.current,
              }
            : tester
        );
      }

      if (requestId !== refreshRequestIdRef.current) {
        return {
          ok: false,
          stale: true,
        };
      }

      setState(nextState);

      const resolvedTesterProfile = user ? nextState.testers.find((tester) => tester.id === user.id) : null;

      if (
        user?.id &&
        pendingLanguageRef.current &&
        resolvedTesterProfile?.preferred_language === pendingLanguageRef.current
      ) {
        pendingLanguageRef.current = null;
      }

      if (
        resolvedTesterProfile?.preferred_language &&
        !pendingLanguageRef.current &&
        !hasManualLanguagePreferenceRef.current &&
        syncedProfileLanguageUserIdRef.current !== user?.id
      ) {
        syncedProfileLanguageUserIdRef.current = user?.id ?? null;
        setLanguageState((previous) =>
          previous === resolvedTesterProfile.preferred_language
            ? previous
            : normalizeSupportedLanguage(resolvedTesterProfile.preferred_language)
        );
      }

      if (!user?.id) {
        syncedProfileLanguageUserIdRef.current = null;
      }

      return {
        ok: true,
        state: nextState,
      };
    } catch (error) {
      if (requestId === refreshRequestIdRef.current) {
        setDataError(
          error?.message ??
            i18n.t('common:messages.dataLoadFailed', {
              defaultValue: 'Could not load the QA platform data.',
            })
        );
      }
      return {
        ok: false,
        error:
          error?.message ??
          i18n.t('common:messages.dataLoadFailed', {
            defaultValue: 'Could not load the QA platform data.',
          }),
      };
    } finally {
      if (requestId === refreshRequestIdRef.current) {
        setIsRefreshing(false);
      }
    }
  }, [repairTesterProfile]);

  React.useEffect(() => {
    localStorage.setItem(QA_LANGUAGE_KEY, language);
    i18n.changeLanguage(language);
  }, [language]);

  React.useEffect(() => {
    localStorage.setItem(QA_THEME_KEY, theme);
  }, [theme]);

  React.useEffect(() => {
    localStorage.setItem(QA_TUTORIAL_KEY, tutorialSeen ? 'true' : 'false');
  }, [tutorialSeen]);

  React.useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setIsInitializing(false);
      return undefined;
    }

    let isMounted = true;

    async function bootstrap() {
      setIsInitializing(true);

      try {
        const { data, error } = await withTimeout(
          supabase.auth.getSession(),
          AUTH_BOOT_TIMEOUT_MS,
          i18n.t('common:messages.authRestoreFailed', {
            defaultValue: 'We could not restore your session. Refresh and try again.',
          })
        );

        if (!isMounted) {
          return;
        }

        if (error) {
          throw error;
        }

        setAuthError('');
        setSession(data.session ?? null);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setSession(null);
        setAuthError(
          error?.message ??
            i18n.t('common:messages.authRestoreFailed', {
              defaultValue: 'We could not restore your session. Refresh and try again.',
            })
        );
      } finally {
        if (isMounted) {
          setIsInitializing(false);
        }
      }
    }

    void bootstrap();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) {
        return;
      }

      setAuthError('');
      setSession(nextSession ?? null);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  React.useEffect(() => {
    if (!isSupabaseConfigured || !supabase || isInitializing) {
      return undefined;
    }

    let cancelled = false;

    async function hydrateState() {
      const result = await refreshData(session?.user ?? null);

      if (cancelled) {
        return;
      }

      if (!result.ok && !session?.user) {
        setState((previous) => ({
          ...previous,
          notifications: [],
          xpEvents: [],
        }));
      }
    }

    void hydrateState();

    return () => {
      cancelled = true;
    };
  }, [isInitializing, refreshData, session?.user?.id]);

  React.useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return undefined;
    }

    const channel = supabase
      .channel('gwil-qa-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'campaigns' }, () => refreshData(session?.user ?? null))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'campaign_test_cases' }, () => refreshData(session?.user ?? null))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'campaign_assignments' }, () => refreshData(session?.user ?? null))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bugs' }, () => refreshData(session?.user ?? null))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, () => refreshData(session?.user ?? null))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => refreshData(session?.user ?? null))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () => refreshData(session?.user ?? null))
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshData, session?.user?.id]);

  React.useEffect(() => {
    if (!currentTester?.id || !supabase) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      supabase
        .from('testers')
        .update({ last_active_at: new Date().toISOString() })
        .eq('id', currentTester.id);
    }, 60_000);

    return () => {
      window.clearInterval(interval);
    };
  }, [currentTester?.id]);

  React.useEffect(() => {
    if (!currentTester?.id || !navigator.onLine) {
      return undefined;
    }

    let cancelled = false;

    async function flushQueue() {
      const queuedReports = await listQueuedBugReports();

      for (const queuedReport of queuedReports) {
        if (cancelled) {
          return;
        }

        const result = await submitBugInternal(queuedReport.payload, true);
        if (result.ok) {
          await removeQueuedBugReport(queuedReport.id);
        }
      }
    }

    const handleOnline = () => {
      flushQueue();
    };

    flushQueue();
    window.addEventListener('online', handleOnline);

    return () => {
      cancelled = true;
      window.removeEventListener('online', handleOnline);
    };
  }, [currentTester?.id]);

  async function submitBugInternal(payload, isQueuedReplay = false) {
    if (!currentTester?.id || !supabase) {
      return {
        ok: false,
        error: i18n.t('common:messages.mustLoginToReport', {
          defaultValue: 'You need to log in before reporting a bug.',
        }),
      };
    }

    let uploadedAttachments = [];

    try {
      uploadedAttachments = await uploadBugAttachments(payload.attachments, currentTester.id);
    } catch (error) {
      return {
        ok: false,
        error:
          error?.message ??
          i18n.t('common:messages.attachmentsUploadFailed', {
            defaultValue: 'Could not upload the bug attachments.',
          }),
      };
    }

    const insertPayload = {
      title: payload.title.trim(),
      severity: payload.severity,
      platform: payload.platform,
      category: payload.category,
      steps_to_reproduce: payload.stepsToReproduce.filter(Boolean),
      expected_result: payload.expectedResult.trim(),
      actual_result: payload.actualResult.trim(),
      reproducibility: payload.reproducibility,
      device_info: payload.deviceInfo ?? {},
      app_version: payload.appVersion || 'unknown',
      environment: payload.environment ?? {},
      attachments: uploadedAttachments,
      tags: payload.tags
        ? payload.tags
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
        : [],
      reporter_id: currentTester.id,
      campaign_id: payload.campaignId || null,
      test_case_id: payload.testCaseId || null,
    };

    const { data, error } = await supabase
      .from('bugs')
      .insert(insertPayload)
      .select('id')
      .single();

    if (error) {
      return {
        ok: false,
        error: error.message,
      };
    }

    await maybeInvokeFunction('calculate-xp', {
      testerId: currentTester.id,
      eventType: ['blocker', 'critical'].includes(payload.severity) ? 'critical_bug_reported' : 'bug_reported',
      referenceType: 'bug',
      referenceId: data.id,
    });

    await maybeInvokeFunction('send-notification', {
      testerId: currentTester.id,
      type: isQueuedReplay ? 'offline_sync' : 'bug_reported',
      title: payload.title.trim(),
      body: isQueuedReplay ? 'Your offline bug report is now live.' : 'Bug reported. Nice catch.',
      referenceType: 'bug',
      referenceId: data.id,
    });

    await clearBugDraft('active-bug-draft');
    await refreshData(session?.user ?? null);

    return {
      ok: true,
      id: data.id,
    };
  }

  function setLanguage(nextLanguage) {
    const normalizedLanguage = normalizeSupportedLanguage(nextLanguage);

    hasManualLanguagePreferenceRef.current = true;
    localStorage.setItem(QA_LANGUAGE_SOURCE_KEY, 'manual');
    syncedProfileLanguageUserIdRef.current = currentTester?.id ?? null;
    pendingLanguageRef.current = normalizedLanguage;
    setLanguageState(normalizedLanguage);

    if (currentTester?.id && supabase) {
      supabase
        .from('testers')
        .update({ preferred_language: normalizedLanguage })
        .eq('id', currentTester.id)
        .then(({ error }) => {
          if (error) {
            setDataError(
              error.message ??
                i18n.t('common:messages.saveFailed', {
                  defaultValue: "Couldn't save that yet. Check your connection and try again.",
                })
            );
            pendingLanguageRef.current = null;
            return;
          }

          if (typeof supabase.auth.updateUser === 'function') {
            supabase.auth.updateUser({
              data: {
                preferred_language: normalizedLanguage,
              },
            }).catch(() => undefined);
          }

          pendingLanguageRef.current = null;
        });
      setState((previous) => ({
        ...previous,
        testers: previous.testers.map((tester) =>
          tester.id === currentTester.id
            ? {
                ...tester,
                preferred_language: normalizedLanguage,
              }
            : tester
        ),
      }));
    }
  }

  function setTheme(nextTheme) {
    setThemeState(nextTheme);
  }

  async function login(email, password) {
    if (!supabase) {
      return {
        ok: false,
        error: i18n.t('common:messages.supabaseNotConfigured', {
          defaultValue: 'Supabase is not configured.',
        }),
      };
    }

    setAuthError('');

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      setAuthError(error.message);
      return {
        ok: false,
        error: error.message,
      };
    }

    setSession(data.session ?? null);

    return {
      ok: true,
      session: data.session ?? null,
    };
  }

  async function logout() {
    if (!supabase) {
      return;
    }

    await supabase.auth.signOut();
    setSession(null);
  }

  async function registerTester(formValues) {
    if (!supabase) {
      return {
        ok: false,
        error: i18n.t('common:messages.supabaseNotConfigured', {
          defaultValue: 'Supabase is not configured.',
        }),
      };
    }

    setAuthError('');

    const { data, error } = await supabase.auth.signUp({
      email: formValues.email.trim().toLowerCase(),
      password: formValues.password,
      options: {
        data: {
          full_name: formValues.fullName.trim(),
          display_name: formValues.displayName.trim(),
          country: formValues.country,
          preferred_language: formValues.preferredLanguage,
          experience_level: formValues.experienceLevel,
          testing_types: formValues.testingTypes,
          devices: formValues.devices,
          tools: formValues.tools,
          availability_hours: formValues.availabilityHours,
          timezone: formValues.timezone,
          notification_prefs: formValues.notificationPrefs,
          profile_links: formValues.profileLinks,
        },
      },
    });

    if (error) {
      setAuthError(error.message);
      return {
        ok: false,
        error: error.message,
      };
    }

    const preferredLanguage = normalizeSupportedLanguage(formValues.preferredLanguage);
    hasManualLanguagePreferenceRef.current = true;
    localStorage.setItem(QA_LANGUAGE_SOURCE_KEY, 'manual');
    pendingLanguageRef.current = preferredLanguage;
    setLanguageState(preferredLanguage);

    if (data.session?.user) {
      setSession(data.session ?? null);
      await repairTesterProfile(data.session.user, formValues);
      await maybeInvokeFunction('calculate-xp', {
        testerId: data.session.user.id,
        eventType: 'register',
        referenceType: 'tester',
        referenceId: data.session.user.id,
      });

      return {
        ok: true,
        testerId: data.session.user.id,
      };
    }

    return {
      ok: true,
      needsEmailConfirmation: true,
    };
  }

  async function updateProfile(patch) {
    if (!currentTester?.id || !supabase) {
      return {
        ok: false,
        error: i18n.t('common:messages.noActiveTester', {
          defaultValue: 'No tester profile is active.',
        }),
      };
    }

    const { error } = await supabase.from('testers').update(patch).eq('id', currentTester.id);

    if (error) {
      return {
        ok: false,
        error: error.message,
      };
    }

    await refreshData(session?.user ?? null);

    return {
      ok: true,
    };
  }

  async function pickCampaign(campaignId) {
    if (!currentTester?.id || !supabase) {
      return {
        ok: false,
        error: i18n.t('common:messages.mustLoginFirst', {
          defaultValue: 'You need to log in first.',
        }),
      };
    }

    const { data, error } = await supabase
      .from('campaign_assignments')
      .upsert(
        {
          campaign_id: campaignId,
          tester_id: currentTester.id,
          status: 'not_started',
        },
        {
          onConflict: 'campaign_id,tester_id',
        }
      )
      .select('id')
      .single();

    if (error) {
      return {
        ok: false,
        error: error.message,
      };
    }

    await refreshData(session?.user ?? null);

    return {
      ok: true,
      id: data?.id ?? null,
    };
  }

  async function updateAssignmentStatus(assignmentId, status, notes = '') {
    if (!currentTester?.id || !supabase) {
      return {
        ok: false,
        error: i18n.t('common:messages.mustLoginFirst', {
          defaultValue: 'You need to log in first.',
        }),
      };
    }

    const previousAssignment = state.assignments.find((assignment) => assignment.id === assignmentId);

    const updatePayload = {
      status,
      notes,
    };

    if (status === 'submitted') {
      updatePayload.submitted_at = new Date().toISOString();
    }

    const { error } = await supabase.from('campaign_assignments').update(updatePayload).eq('id', assignmentId);

    if (error) {
      return {
        ok: false,
        error: error.message,
      };
    }

    if (
      status === 'submitted' &&
      !['submitted', 'reviewed', 'accepted'].includes(previousAssignment?.status ?? '')
    ) {
      await maybeInvokeFunction('calculate-xp', {
        testerId: currentTester.id,
        eventType: 'test_result',
        referenceType: 'assignment',
        referenceId: assignmentId,
      });
    }

    await refreshData(session?.user ?? null);

    return {
      ok: true,
    };
  }

  async function submitTestResult(payload) {
    if (!currentTester?.id || !supabase) {
      return {
        ok: false,
        error: i18n.t('common:messages.mustLoginFirst', {
          defaultValue: 'You need to log in first.',
        }),
      };
    }

    const basePayload = {
      status: payload.status,
      actual_result: payload.actualResult?.trim() ?? '',
      attachments: payload.attachments ?? [],
      device_info: payload.deviceInfo ?? {},
      submitted_at: new Date().toISOString(),
    };

    const query = payload.resultId
      ? supabase
          .from('test_results')
          .update(basePayload)
          .eq('id', payload.resultId)
          .eq('tester_id', currentTester.id)
      : supabase.from('test_results').insert({
          ...basePayload,
          test_case_id: payload.testCaseId,
          tester_id: currentTester.id,
          campaign_id: payload.campaignId,
        });

    const { data, error } = await query.select('id').single();

    if (error) {
      return {
        ok: false,
        error: error.message,
      };
    }

    if (!payload.resultId) {
      await maybeInvokeFunction('calculate-xp', {
        testerId: currentTester.id,
        eventType: 'test_result',
        referenceType: 'test_case',
        referenceId: payload.testCaseId,
      });
    }

    await refreshData(session?.user ?? null);

    return {
      ok: true,
      id: data.id,
    };
  }

  async function addComment({ parentType, parentId, body, attachments = [] }) {
    if (!currentTester?.id || !body.trim() || !supabase) {
      return {
        ok: false,
        error: i18n.t('common:messages.emptyComment', {
          defaultValue: 'Comment body is empty.',
        }),
      };
    }

    const { data, error } = await supabase
      .from('comments')
      .insert({
        parent_type: parentType,
        parent_id: parentId,
        author_id: currentTester.id,
        body: body.trim(),
        attachments,
      })
      .select('id')
      .single();

    if (error) {
      return {
        ok: false,
        error: error.message,
      };
    }

    const parentBug = parentType === 'bug' ? state.bugs.find((bug) => bug.id === parentId) : null;
    if (parentBug && parentBug.reporter_id !== currentTester.id) {
      await maybeInvokeFunction('calculate-xp', {
        testerId: currentTester.id,
        eventType: 'helpful_comment',
        referenceType: parentType,
        referenceId: parentId,
      });

      await maybeInvokeFunction('send-notification', {
        testerId: parentBug.reporter_id,
        type: 'comment',
        title: 'New comment on your bug',
        body: body.trim(),
        referenceType: parentType,
        referenceId: parentId,
      });
    }

    await refreshData(session?.user ?? null);

    return {
      ok: true,
      id: data.id,
    };
  }

  async function updateBugStatus(bugId, status) {
    if (!currentTester?.is_admin || !supabase) {
      return {
        ok: false,
        error: i18n.t('common:messages.adminOnly', {
          defaultValue: 'Admin access required.',
        }),
      };
    }

    const previousBug = state.bugs.find((bug) => bug.id === bugId);

    const { error } = await supabase
      .from('bugs')
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', bugId);

    if (error) {
      return {
        ok: false,
        error: error.message,
      };
    }

    if (previousBug?.reporter_id) {
      await maybeInvokeFunction('send-notification', {
        testerId: previousBug.reporter_id,
        type: 'status_change',
        title: `Bug status updated to ${status}`,
        body: previousBug.title,
        referenceType: 'bug',
        referenceId: bugId,
      });

      if (
        previousBug.status === 'new' &&
        ['triaged', 'in_progress', 'fixed', 'verified', 'closed'].includes(status)
      ) {
        await maybeInvokeFunction('calculate-xp', {
          testerId: previousBug.reporter_id,
          eventType: 'bug_confirmed',
          referenceType: 'bug',
          referenceId: bugId,
        });
      }
    }

    await refreshData(session?.user ?? null);

    return {
      ok: true,
    };
  }

  async function createCampaign(payload) {
    if (!currentTester?.is_admin || !supabase) {
      return {
        ok: false,
        error: i18n.t('common:messages.adminOnly', {
          defaultValue: 'Admin access required.',
        }),
      };
    }

    const { data, error } = await supabase
      .from('campaigns')
      .insert({
        title_en: payload.title.en,
        title_ru: payload.title.ru,
        title_hi: payload.title.hi,
        description_en: payload.description.en,
        description_ru: payload.description.ru,
        description_hi: payload.description.hi,
        platforms: payload.platforms,
        app_version: payload.appVersion,
        testing_types: payload.testingTypes,
        priority: payload.priority,
        status: payload.status,
        deadline: payload.deadline,
        max_testers: payload.maxTesters ? Number(payload.maxTesters) : null,
        created_by: currentTester.id,
      })
      .select('id')
      .single();

    if (error) {
      return {
        ok: false,
        error: error.message,
      };
    }

    if (payload.testCases?.length) {
      const testCaseRows = payload.testCases.map((testCase, index) => ({
        campaign_id: data.id,
        title_en: testCase.title.en,
        title_ru: testCase.title.ru,
        title_hi: testCase.title.hi,
        steps: testCase.steps,
        order_index: index,
      }));

      const { error: testCaseError } = await supabase.from('campaign_test_cases').insert(testCaseRows);
      if (testCaseError) {
        return {
          ok: false,
          error: testCaseError.message,
        };
      }
    }

    await refreshData(session?.user ?? null);

    return {
      ok: true,
      id: data.id,
    };
  }

  function markTutorialSeen() {
    setTutorialSeen(true);
  }

  async function markNotificationRead(notificationId, isRead = true) {
    if (!currentTester?.id || !supabase) {
      return {
        ok: false,
        error: i18n.t('common:messages.mustLoginFirst', {
          defaultValue: 'You need to log in first.',
        }),
      };
    }

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: isRead })
      .eq('id', notificationId)
      .eq('tester_id', currentTester.id);

    if (error) {
      return {
        ok: false,
        error: error.message,
      };
    }

    await refreshData(session?.user ?? null);

    return {
      ok: true,
    };
  }

  async function markAllNotificationsRead() {
    if (!currentTester?.id || !supabase) {
      return {
        ok: false,
        error: i18n.t('common:messages.mustLoginFirst', {
          defaultValue: 'You need to log in first.',
        }),
      };
    }

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('tester_id', currentTester.id)
      .eq('is_read', false);

    if (error) {
      return {
        ok: false,
        error: error.message,
      };
    }

    await refreshData(session?.user ?? null);

    return {
      ok: true,
    };
  }

  function findSimilarBugs(query) {
    if (!query.trim()) {
      return [];
    }

    const fuse = new Fuse(state.bugs, {
      keys: ['title', 'expected_result', 'actual_result', 'tags'],
      threshold: 0.34,
    });

    return fuse.search(query).slice(0, 5).map((result) => result.item);
  }

  const value = {
    state,
    language,
    theme,
    tutorialSeen,
    currentTester,
    dashboardStats,
    leaderboard,
    xpProgress: currentTester ? getXpProgress(currentTester.xp) : null,
    isAuthenticated: Boolean(session?.user?.id),
    isConfigured: isSupabaseConfigured,
    isInitializing,
    isRefreshing,
    authError,
    dataError,
    setLanguage,
    setTheme,
    login,
    logout,
    registerTester,
    updateProfile,
    pickCampaign,
    updateAssignmentStatus,
    submitTestResult,
    submitBug: (payload) => submitBugInternal(payload, false),
    addComment,
    updateBugStatus,
    createCampaign,
    markTutorialSeen,
    markNotificationRead,
    markAllNotificationsRead,
    findSimilarBugs,
    refreshData: () => refreshData(session?.user ?? null),
  };

  return <QaAppContext.Provider value={value}>{children}</QaAppContext.Provider>;
}

export function useQaAppContext() {
  const context = React.useContext(QaAppContext);

  if (!context) {
    throw new Error('useQaAppContext must be used within QaAppProvider');
  }

  return context;
}
