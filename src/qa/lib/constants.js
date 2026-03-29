export const QA_STORAGE_KEY = 'gwil-qa-state-v1';
export const QA_LANGUAGE_KEY = 'gwil-qa-language';
export const QA_LANGUAGE_SOURCE_KEY = 'gwil-qa-language-source';
export const QA_THEME_KEY = 'gwil-qa-theme';
export const QA_TUTORIAL_KEY = 'gwil-qa-tutorial-seen';
export const QA_DRAFT_ID = 'active-bug-draft';
export const BUG_ATTACHMENTS_BUCKET = 'qa-bug-attachments';

export const SUPPORTED_LANGUAGES = ['en', 'ru', 'hi'];
export const QA_NAMESPACES = ['common', 'landing', 'dashboard', 'bugReport', 'campaigns', 'admin'];

export const EXPERIENCE_LEVELS = ['beginner', 'intermediate', 'advanced', 'professional'];
export const PRIORITY_LEVELS = ['critical', 'high', 'medium', 'low'];
export const BUG_SEVERITIES = ['blocker', 'critical', 'major', 'minor', 'cosmetic', 'suggestion'];
export const BUG_CATEGORIES = ['game_flow', 'scoring', 'ui_ux', 'performance', 'crash', 'localization', 'security', 'accessibility', 'other'];
export const BUG_STATUSES = ['new', 'triaged', 'in_progress', 'fixed', 'verified', 'closed', 'wont_fix', 'duplicate', 'cannot_reproduce'];
export const TASK_STATUSES = ['not_started', 'in_progress', 'submitted', 'reviewed', 'accepted', 'rejected'];
export const TEST_RESULT_STATUSES = ['pass', 'fail', 'blocked', 'skipped'];
export const REPRODUCIBILITY_OPTIONS = ['always', 'sometimes', 'rare', 'once'];
export const AVAILABILITY_OPTIONS = ['1-2', '3-5', '5-10', '10+'];
export const NOTIFICATION_OPTIONS = ['daily', 'weekly', 'realtime'];
export const CAMPAIGN_STATUSES = ['draft', 'active', 'completed', 'archived'];
export const PLATFORMS = ['ios', 'android', 'web'];
export const PARENT_TYPES = ['bug', 'campaign', 'announcement'];

export const TESTING_TYPE_IDS = [
  'manual_functional',
  'ui_ux',
  'exploratory',
  'regression',
  'accessibility',
  'performance',
  'security',
  'api',
  'automation',
  'localization',
  'cross_browser',
  'mobile_device',
  'network_conditions',
];

export const DEVICE_IDS = [
  'iphone_older',
  'iphone_mid',
  'iphone_latest',
  'android_budget',
  'android_mid',
  'android_flagship',
  'tablet',
  'desktop_windows',
  'desktop_macos',
  'desktop_linux',
  'desktop_chromeos',
  'browser_chrome',
  'browser_safari',
  'browser_firefox',
  'browser_edge',
  'browser_arc',
  'browser_brave',
  'browser_samsung',
];

export const TOOL_IDS = [
  'selenium',
  'cypress',
  'playwright',
  'appium',
  'postman',
  'insomnia',
  'charles',
  'mitmproxy',
  'browserstack',
  'lambdatest',
  'jira',
  'linear',
  'github_issues',
  'screen_recording',
];

export const BADGE_IDS = [
  'first_blood',
  'sharp_eye',
  'blocker_buster',
  'polyglot',
  'cross_platform',
  'speed_demon',
  'streak_master',
  'security_hawk',
  'a11y_champion',
  'team_player',
  'centurion',
  'og_tester',
];

export const LEVELS = [
  {
    id: 'newbie',
    minXp: 0,
    maxXp: 100,
    accent: 'from-fuchsia-500 via-pink-500 to-orange-400',
  },
  {
    id: 'bug_spotter',
    minXp: 100,
    maxXp: 500,
    accent: 'from-pink-500 via-orange-400 to-amber-300',
  },
  {
    id: 'qa_explorer',
    minXp: 500,
    maxXp: 1500,
    accent: 'from-sky-500 via-cyan-400 to-emerald-400',
  },
  {
    id: 'test_ninja',
    minXp: 1500,
    maxXp: 5000,
    accent: 'from-blue-500 via-indigo-500 to-fuchsia-500',
  },
  {
    id: 'bug_slayer',
    minXp: 5000,
    maxXp: 15000,
    accent: 'from-orange-500 via-pink-500 to-red-500',
  },
  {
    id: 'qa_legend',
    minXp: 15000,
    maxXp: Number.POSITIVE_INFINITY,
    accent: 'from-emerald-400 via-sky-500 to-fuchsia-500',
  },
];

export const COUNTRIES = [
  'Uzbekistan',
  'India',
  'Russia',
  'United States',
  'United Kingdom',
  'Germany',
  'Brazil',
  'Japan',
  'South Korea',
  'Nigeria',
  'Turkey',
  'Indonesia',
  'Canada',
  'Other',
];

export const MOBILE_NAV_ITEMS = [
  { id: 'dashboard', to: '/qa/dashboard', icon: 'LayoutGrid' },
  { id: 'campaigns', to: '/qa/campaigns', icon: 'ClipboardList' },
  { id: 'report', to: '/qa/report', icon: 'Bug' },
  { id: 'leaderboard', to: '/qa/leaderboard', icon: 'Trophy' },
  { id: 'profile', to: '/qa/profile', icon: 'UserRound' },
];

export const ACTIVITY_TYPES = {
  BUG_REPORTED: 'bug_reported',
  CAMPAIGN_PICKED: 'campaign_picked',
  TASK_SUBMITTED: 'task_submitted',
  BUG_FIXED: 'bug_fixed',
  CAMPAIGN_LAUNCHED: 'campaign_launched',
  COMMENT_ADDED: 'comment_added',
  XP_EARNED: 'xp_earned',
};

export const ANNOUNCEMENT_TYPES = ['release', 'campaign_launch', 'bug_fix', 'shoutout', 'general'];
export const LEADERBOARD_FILTERS = ['xp', 'bugs', 'tests'];
export const AUTOMATION_LANGUAGES = ['javascript', 'python', 'java', 'swift', 'kotlin', 'other'];
